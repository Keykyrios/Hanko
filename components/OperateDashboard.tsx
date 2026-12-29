"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Benchmark } from "@/lib/engine/benchmark";
import type { Summary } from "@/lib/engine/metrics";
import { usd, int, pct, ms, ago, HALT_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Health {
  status: string;
  version: string;
  provider: string;
  checks: { runStore: string };
  process: { uptimeSeconds: number; rssMb: number; heapUsedMb: number; eventLoopP99Ms: number };
}
interface Metrics {
  summary: Summary;
  process: Health["process"];
}

export default function OperateDashboard({ bundled }: { bundled: Benchmark }) {
  const [health, setHealth] = useState<Health | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [bench, setBench] = useState<Benchmark>(bundled);
  const [source, setSource] = useState<"bundled" | "live">("bundled");
  const [gw, setGw] = useState<{ sessions: number; halted: number; calls: number; blocked: number; costUsd: number; masked: number } | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number; label: string } | null>(null);

  const refresh = useCallback(async () => {
    fetch("/api/gateway/summary").then((r) => r.json()).then(setGw).catch(() => null);
    const [h, m, b] = await Promise.all([
      fetch("/api/health").then((r) => r.json()).catch(() => null),
      fetch("/api/metrics").then((r) => r.json()).catch(() => null),
      fetch("/api/benchmark").then((r) => r.json()).catch(() => null),
    ]);
    if (h) setHealth(h);
    if (m) setMetrics(m);
    if (b?.benchmark) {
      setBench(b.benchmark);
      setSource(b.live ? "live" : "bundled");
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 8000);
    return () => clearInterval(t);
  }, [refresh]);

  async function runBench() {
    setProgress({ done: 0, total: 12, label: "Starting" });
    const res = await fetch("/api/benchmark", { method: "POST" });
    if (!res.ok || !res.body) {
      setProgress(null);
      return;
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i: number;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const chunk = buf.slice(0, i);
        buf = buf.slice(i + 2);
        if (!chunk.startsWith("data: ")) continue;
        const e = JSON.parse(chunk.slice(6));
        if (e.type === "progress") setProgress({ done: e.done, total: e.total, label: e.label });
        if (e.type === "done") {
          setBench(e.benchmark);
          setSource("live");
        }
      }
    }
    setProgress(null);
    refresh();
  }

  const s = metrics?.summary;
  const ok = health?.status === "ok";

  return (
    <div className="mx-auto max-w-[1320px] space-y-16 px-5 py-12 md:px-10">
      {/* Health */}
      <section aria-labelledby="h-health">
        <h2 id="h-health" className="display text-3xl">Service health</h2>
        <div className="mt-5 grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-6">
          <Cell k="Status" v={health ? (ok ? "Healthy" : "Degraded") : "Checking"} tone={health ? (ok ? "ok" : "bad") : undefined} />
          <Cell k="Uptime" v={health ? ms(health.process.uptimeSeconds * 1000) : "-"} />
          <Cell k="Memory (RSS)" v={health ? `${health.process.rssMb} MB` : "-"} />
          <Cell k="Event loop p99" v={health ? `${health.process.eventLoopP99Ms} ms` : "-"} />
          <Cell k="Run store" v={health?.checks.runStore ?? "-"} />
          <Cell k="Model provider" v={health?.provider ?? "-"} />
        </div>
        <p className="mt-3 text-sm text-sumi-soft">
          Live from <a className="underline" href="/api/health">/api/health</a>. Refreshes every 8 seconds. Prometheus scrapes <a className="underline" href="/api/metrics/prom">/api/metrics/prom</a>.
        </p>
      </section>

      {/* Gateway traffic */}
      <section aria-labelledby="h-gw">
        <h2 id="h-gw" className="display text-3xl">Gateway traffic</h2>
        <p className="mt-2 max-w-2xl text-sumi-soft">Real calls that went through the gateway on this server, from the playground or from your own agent.</p>
        <div className="mt-5 grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-6">
          <Cell k="Runs" v={gw ? String(gw.sessions) : "-"} />
          <Cell k="Halted" v={gw ? String(gw.halted) : "-"} />
          <Cell k="Calls forwarded" v={gw ? String(gw.calls) : "-"} />
          <Cell k="Calls refused" v={gw ? String(gw.blocked) : "-"} />
          <Cell k="Metered spend" v={gw ? usd(gw.costUsd) : "-"} />
          <Cell k="Private items masked" v={gw ? String(gw.masked) : "-"} />
        </div>
      </section>

      {/* With and without */}
      <section aria-labelledby="h-bench">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="h-bench" className="display text-3xl">Scenario lab: cost with and without Hanko</h2>
            <p className="mt-2 max-w-2xl text-sumi-soft">
              Each failure scenario was run once with Hanko off and once with it on. {source === "live" ? "These numbers are from a run on this server." : "These numbers come from the committed benchmark file."} Modelled prices, simulated agents.
            </p>
          </div>
          <button className="btn btn-ink" onClick={runBench} disabled={!!progress}>
            {progress ? `Running ${progress.done} of ${progress.total}` : "Run the benchmark now"}
          </button>
        </div>
        {progress && <p className="mt-3 text-sm" aria-live="polite">{progress.label}</p>}

        <div className="mt-8 border border-sumi/25 bg-gofun">
          <div className="hidden grid-cols-[1.3fr_3fr_1fr] gap-4 border-b border-sumi/15 px-5 py-3 text-sm font-bold md:grid">
            <span>Scenario</span>
            <span>
              <i className="mr-1 inline-block h-3 w-3 bg-shu align-middle" /> Without Hanko &nbsp;
              <i className="mr-1 inline-block h-3 w-3 bg-ai align-middle" /> With Hanko
            </span>
            <span className="text-right">Saved</span>
          </div>
          {bench.rows.map((r) => (
            <div key={r.scenario} className="grid gap-3 border-b border-sumi/10 px-5 py-4 md:grid-cols-[1.3fr_3fr_1fr] md:items-center md:gap-4">
              <div>
                <p className="font-bold">{r.title}</p>
                <p className="text-sm text-sumi-soft">
                  {r.on.status === "halted" ? `Stopped: ${HALT_LABEL[r.on.haltReason ?? ""] ?? "halted"}` : "Completed"}
                  {r.on.redactions ? ` · ${r.on.redactions} masked` : ""}
                  {r.on.denied ? ` · ${r.on.denied} blocked` : ""}
                  {r.on.cacheHits ? ` · ${r.on.cacheHits} cached` : ""}
                </p>
              </div>
              <div className="space-y-1.5">
                <Bar value={100} label={usd(r.off.costUsd)} cls="bg-shu" />
                <Bar value={Math.max(1.2, (r.on.costUsd / (r.off.costUsd || 1)) * 100)} label={usd(r.on.costUsd)} cls="bg-ai" />
              </div>
              <p className="tnum display text-2xl md:text-right">{pct(r.savedPct)}</p>
            </div>
          ))}
          <div className="grid gap-3 bg-washi px-5 py-4 md:grid-cols-[1.3fr_3fr_1fr] md:gap-4">
            <p className="font-bold">All scenarios</p>
            <p className="tnum">
              {usd(bench.totalOff)} without, {usd(bench.totalOn)} with
            </p>
            <p className="tnum display text-2xl md:text-right">{pct(bench.savedPct)}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-sumi-soft">
          Bars compare each scenario to its own unguarded cost, so a small bar means a large saving. The runaway loop dominates the total because it is the one case with no natural end.
        </p>
      </section>

      {/* Live totals */}
      <section aria-labelledby="h-live">
        <h2 id="h-live" className="display text-3xl">Everything this server has run</h2>
        <div className="mt-5 grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-6">
          <Cell k="Runs" v={s ? String(s.runs) : "-"} />
          <Cell k="Halted by Hanko" v={s ? String(s.halted) : "-"} />
          <Cell k="Modelled spend" v={s ? usd(s.costUsd) : "-"} />
          <Cell k="Cache hits" v={s ? String(s.cacheHits) : "-"} />
          <Cell k="Identifiers masked" v={s ? int(s.redactions) : "-"} />
          <Cell k="Actions blocked" v={s ? int(s.denied) : "-"} />
        </div>

        <div className="mt-8 grid gap-8 md:grid-cols-[1fr_2fr]">
          <div className="border border-sumi/25 bg-gofun p-5">
            <h3 className="font-bold">Why runs were halted</h3>
            {s && Object.keys(s.haltsByReason).length ? (
              <ul className="mt-4 space-y-3">
                {Object.entries(s.haltsByReason).map(([k, v]) => (
                  <li key={k}>
                    <div className="flex justify-between text-sm">
                      <span>{HALT_LABEL[k] ?? k}</span>
                      <span className="tnum font-mono">{v}</span>
                    </div>
                    <div className="mt-1 h-3 bg-washi">
                      <div className="h-full bg-sumi" style={{ width: `${(v / s.halted) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sumi-soft">No halts yet. Run the benchmark or open the console.</p>
            )}
            <p className="mt-5 text-sm text-sumi-soft">
              Step latency p50 {s ? ms(s.p50StepMs) : "-"}, p95 {s ? ms(s.p95StepMs) : "-"} (modelled for simulated calls).
            </p>
          </div>

          <div className="overflow-x-auto border border-sumi/25 bg-gofun">
            <table className="w-full text-left text-[15px]">
              <caption className="border-b border-sumi/15 px-4 py-3 text-left font-bold">Recent runs</caption>
              <thead>
                <tr className="border-b border-sumi/15 text-sm">
                  <th className="px-4 py-2 font-bold">Run</th>
                  <th className="px-2 py-2 font-bold">Scenario</th>
                  <th className="px-2 py-2 font-bold">Hanko</th>
                  <th className="px-2 py-2 font-bold">Outcome</th>
                  <th className="px-2 py-2 text-right font-bold">Spent</th>
                  <th className="px-4 py-2 text-right font-bold">When</th>
                </tr>
              </thead>
              <tbody>
                {(s?.recent ?? []).map((r) => (
                  <tr key={r.id} className="border-b border-sumi/10">
                    <td className="px-4 py-2 font-mono text-sm">
                      <Link className="underline" href={`/runs/${r.id}`}>{r.id}</Link>
                    </td>
                    <td className="px-2 py-2">{r.scenario}</td>
                    <td className="px-2 py-2">{r.governance ? "On" : "Off"}</td>
                    <td className={cn("px-2 py-2", r.status === "halted" && "font-bold text-shu")}>{r.status === "halted" ? HALT_LABEL[r.haltReason ?? ""] ?? "Halted" : r.status}</td>
                    <td className="tnum px-2 py-2 text-right font-mono">{usd(r.costUsd)}</td>
                    <td className="px-4 py-2 text-right text-sm text-sumi-soft">{ago(r.at)}</td>
                  </tr>
                ))}
                {!s?.recent.length && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-sumi-soft">No runs yet on this server.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

function Cell({ k, v, tone }: { k: string; v: string; tone?: "ok" | "bad" }) {
  return (
    <div className="bg-gofun px-4 py-4">
      <p className={cn("tnum display text-2xl md:text-3xl", tone === "ok" && "text-matsuba", tone === "bad" && "text-shu")}>{v}</p>
      <p className="mt-1 text-sm text-sumi-soft">{k}</p>
    </div>
  );
}

function Bar({ value, label, cls }: { value: number; label: string; cls: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-4 flex-1 bg-washi">
        <div className={cn("h-full", cls)} style={{ width: `${value}%` }} />
      </div>
      <span className="tnum w-20 text-right font-mono text-sm">{label}</span>
    </div>
  );
}
