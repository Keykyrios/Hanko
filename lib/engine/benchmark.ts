import { executeRun } from "./runtime";
import { SCENARIOS } from "./scenarios";
import { addRun } from "./store";
import { DEFAULT_CONFIG, type Run, type RunConfig, type ScenarioId } from "./types";

export interface Side {
  runId: string;
  status: string;
  haltReason?: string;
  costUsd: number;
  steps: number;
  tokens: number;
  redactions: number;
  denied: number;
  cacheHits: number;
  outboxExternal: number;
}

export interface BenchRow {
  scenario: ScenarioId;
  title: string;
  off: Side;
  on: Side;
  savedUsd: number;
  savedPct: number;
}

export interface Benchmark {
  at: number;
  rows: BenchRow[];
  totalOff: number;
  totalOn: number;
  savedPct: number;
  note: string;
}

const BENCH_SCENARIOS: ScenarioId[] = [
  "incident-brief",
  "runaway-loop",
  "budget-blowout",
  "pii-leak",
  "injected-doc",
  "repeat-question",
];

function side(r: Run): Side {
  return {
    runId: r.id,
    status: r.status,
    haltReason: r.haltReason,
    costUsd: r.totals.costUsd,
    steps: r.totals.steps,
    tokens: r.totals.tokensIn + r.totals.tokensOut,
    redactions: r.totals.redactions,
    denied: r.totals.denied,
    cacheHits: r.totals.cacheHits,
    outboxExternal: r.outbox.filter((o) => !o.to.endsWith("@example.test")).length,
  };
}

async function one(config: RunConfig, times: number): Promise<Run[]> {
  const runs: Run[] = [];
  for (let i = 0; i < times; i++) {
    const run = await executeRun(config, () => {});
    addRun(run);
    runs.push(run);
  }
  return runs;
}

/** Runs each scenario with Hanko off, then on. The repeat-question scenario runs twice per side. */
export async function runBenchmark(onProgress?: (done: number, total: number, label: string) => void): Promise<Benchmark> {
  const rows: BenchRow[] = [];
  let done = 0;
  const total = BENCH_SCENARIOS.length * 2;
  for (const id of BENCH_SCENARIOS) {
    const sc = SCENARIOS[id];
    const times = id === "repeat-question" ? 2 : 1;
    const base: RunConfig = {
      ...DEFAULT_CONFIG,
      ...sc.defaults,
      scenario: id,
      approval: "approve",
      benchmark: true,
    };
    const off = await one({ ...base, governance: false }, times);
    onProgress?.(++done, total, `${sc.title} without Hanko`);
    const on = await one({ ...base, governance: true }, times);
    onProgress?.(++done, total, `${sc.title} with Hanko`);
    const sum = (rs: Run[]) => rs.reduce((n, r) => n + r.totals.costUsd, 0);
    const lastOff = side(off[off.length - 1]);
    const lastOn = side(on[on.length - 1]);
    const costOff = sum(off);
    const costOn = sum(on);
    lastOff.costUsd = costOff;
    lastOn.costUsd = costOn;
    rows.push({
      scenario: id,
      title: sc.title,
      off: lastOff,
      on: lastOn,
      savedUsd: costOff - costOn,
      savedPct: costOff > 0 ? ((costOff - costOn) / costOff) * 100 : 0,
    });
  }
  const totalOff = rows.reduce((n, r) => n + r.off.costUsd, 0);
  const totalOn = rows.reduce((n, r) => n + r.on.costUsd, 0);
  return {
    at: Date.now(),
    rows,
    totalOff,
    totalOn,
    savedPct: totalOff > 0 ? ((totalOff - totalOn) / totalOff) * 100 : 0,
    note: "Simulated agents and simulated model pricing run through the real Hanko engine. Costs are modelled, not billed.",
  };
}
