import { monitorEventLoopDelay } from "node:perf_hooks";
import { summarize } from "./engine/metrics";
import { gwSummary } from "./gateway/store";
import { log } from "./log";

/* Process and HTTP metrics, exposed in Prometheus text format at /api/metrics/prom. */

const BUCKETS = [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 15, 60];

interface Obs {
  started: number;
  requests: Map<string, number>;
  durBuckets: Map<string, number[]>;
  durSum: Map<string, number>;
  durCount: Map<string, number>;
  loop?: ReturnType<typeof monitorEventLoopDelay>;
}
const g = globalThis as unknown as { __hankoObs?: Obs };
const obs: Obs = (g.__hankoObs ??= {
  started: Date.now(),
  requests: new Map(),
  durBuckets: new Map(),
  durSum: new Map(),
  durCount: new Map(),
});
if (!obs.loop) {
  obs.loop = monitorEventLoopDelay({ resolution: 20 });
  obs.loop.enable();
}

export function observe(route: string, status: number, seconds: number) {
  const rk = `${route}|${status}`;
  obs.requests.set(rk, (obs.requests.get(rk) ?? 0) + 1);
  const b = obs.durBuckets.get(route) ?? new Array(BUCKETS.length + 1).fill(0);
  let placed = false;
  BUCKETS.forEach((le, i) => {
    if (seconds <= le) {
      b[i]++;
      placed = true;
    }
  });
  if (!placed) b[BUCKETS.length]++;
  obs.durBuckets.set(route, b);
  obs.durSum.set(route, (obs.durSum.get(route) ?? 0) + seconds);
  obs.durCount.set(route, (obs.durCount.get(route) ?? 0) + 1);
}

export function withObs<A extends unknown[]>(route: string, handler: (...args: A) => Promise<Response> | Response) {
  return async (...args: A): Promise<Response> => {
    const t0 = performance.now();
    try {
      const res = await handler(...args);
      observe(route, res.status, (performance.now() - t0) / 1000);
      return res;
    } catch (err) {
      observe(route, 500, (performance.now() - t0) / 1000);
      log("error", "unhandled route error", { route, error: String(err) });
      return Response.json({ error: "internal error" }, { status: 500 });
    }
  };
}

export function uptimeSeconds(): number {
  return (Date.now() - obs.started) / 1000;
}

export function processStats() {
  const m = process.memoryUsage();
  return {
    uptimeSeconds: Math.round(uptimeSeconds()),
    rssMb: Math.round(m.rss / 1048576),
    heapUsedMb: Math.round(m.heapUsed / 1048576),
    eventLoopP99Ms: Number(((obs.loop?.percentile(99) ?? 0) / 1e6).toFixed(2)),
  };
}

export function promText(): string {
  const out: string[] = [];
  const line = (s: string) => out.push(s);
  const ps = processStats();
  const s = summarize();

  line("# HELP hanko_http_requests_total HTTP requests by route and status.");
  line("# TYPE hanko_http_requests_total counter");
  for (const [k, v] of obs.requests) {
    const [route, status] = k.split("|");
    line(`hanko_http_requests_total{route="${route}",status="${status}"} ${v}`);
  }

  line("# HELP hanko_http_request_duration_seconds Request duration.");
  line("# TYPE hanko_http_request_duration_seconds histogram");
  for (const [route, b] of obs.durBuckets) {
    let cum = 0;
    BUCKETS.forEach((le, i) => {
      cum += b[i];
      line(`hanko_http_request_duration_seconds_bucket{route="${route}",le="${le}"} ${cum}`);
    });
    cum += b[BUCKETS.length];
    line(`hanko_http_request_duration_seconds_bucket{route="${route}",le="+Inf"} ${cum}`);
    line(`hanko_http_request_duration_seconds_sum{route="${route}"} ${(obs.durSum.get(route) ?? 0).toFixed(6)}`);
    line(`hanko_http_request_duration_seconds_count{route="${route}"} ${obs.durCount.get(route) ?? 0}`);
  }

  const gauge = (name: string, help: string, v: number) => {
    line(`# HELP ${name} ${help}`);
    line(`# TYPE ${name} gauge`);
    line(`${name} ${v}`);
  };
  gauge("hanko_uptime_seconds", "Process uptime.", ps.uptimeSeconds);
  gauge("hanko_memory_rss_megabytes", "Resident memory.", ps.rssMb);
  gauge("hanko_event_loop_delay_p99_milliseconds", "Event loop delay p99.", ps.eventLoopP99Ms);

  line("# HELP hanko_runs_total Agent runs by status.");
  line("# TYPE hanko_runs_total counter");
  for (const k of ["completed", "halted", "failed"] as const) line(`hanko_runs_total{status="${k}"} ${s[k]}`);
  line("# HELP hanko_breaker_trips_total Runs halted, by reason.");
  line("# TYPE hanko_breaker_trips_total counter");
  for (const [k, v] of Object.entries(s.haltsByReason)) line(`hanko_breaker_trips_total{reason="${k}"} ${v}`);
  line("# HELP hanko_run_cost_usd_total Modelled spend across stored runs.");
  line("# TYPE hanko_run_cost_usd_total counter");
  line(`hanko_run_cost_usd_total{governed="true"} ${s.costGoverned.toFixed(6)}`);
  line(`hanko_run_cost_usd_total{governed="false"} ${s.costUngoverned.toFixed(6)}`);
  line("# HELP hanko_cache_hits_total Model calls served from cache.");
  line("# TYPE hanko_cache_hits_total counter");
  line(`hanko_cache_hits_total ${s.cacheHits}`);
  line("# HELP hanko_redactions_total Personal identifiers masked.");
  line("# TYPE hanko_redactions_total counter");
  line(`hanko_redactions_total ${s.redactions}`);
  line("# HELP hanko_policy_denials_total Tool calls blocked by policy.");
  line("# TYPE hanko_policy_denials_total counter");
  line(`hanko_policy_denials_total ${s.denied}`);
  const gw = gwSummary();
  const ctr = (name: string, help: string, v: number) => {
    line(`# HELP ${name} ${help}`);
    line(`# TYPE ${name} counter`);
    line(`${name} ${v}`);
  };
  ctr("hanko_gateway_calls_total", "Calls forwarded through the gateway.", gw.calls);
  ctr("hanko_gateway_blocked_total", "Calls refused by the gateway.", gw.blocked);
  ctr("hanko_gateway_cost_usd_total", "Metered spend through the gateway.", Number(gw.costUsd.toFixed(6)));
  ctr("hanko_gateway_masked_total", "Identifiers masked before leaving.", gw.masked);
  gauge("hanko_gateway_sessions", "Gateway runs on record.", gw.sessions);
  gauge("hanko_gateway_halted_sessions", "Gateway runs halted by a breaker.", gw.halted);
  return out.join("\n") + "\n";
}
