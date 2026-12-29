import { listRuns } from "./store";
import type { Run } from "./types";

export interface Summary {
  runs: number;
  completed: number;
  halted: number;
  failed: number;
  costUsd: number;
  tokens: number;
  cacheHits: number;
  redactions: number;
  denied: number;
  haltsByReason: Record<string, number>;
  governed: number;
  ungoverned: number;
  costGoverned: number;
  costUngoverned: number;
  p50StepMs: number;
  p95StepMs: number;
  recent: { id: string; scenario: string; governance: boolean; status: string; haltReason?: string; costUsd: number; steps: number; at: number }[];
}

function pct(sorted: number[], p: number): number {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

export function summarize(runs: Run[] = listRuns()): Summary {
  const s: Summary = {
    runs: runs.length,
    completed: 0,
    halted: 0,
    failed: 0,
    costUsd: 0,
    tokens: 0,
    cacheHits: 0,
    redactions: 0,
    denied: 0,
    haltsByReason: {},
    governed: 0,
    ungoverned: 0,
    costGoverned: 0,
    costUngoverned: 0,
    p50StepMs: 0,
    p95StepMs: 0,
    recent: [],
  };
  const latencies: number[] = [];
  for (const r of runs) {
    s[r.status]++;
    s.costUsd += r.totals.costUsd;
    s.tokens += r.totals.tokensIn + r.totals.tokensOut;
    s.cacheHits += r.totals.cacheHits;
    s.redactions += r.totals.redactions;
    s.denied += r.totals.denied;
    if (r.haltReason) s.haltsByReason[r.haltReason] = (s.haltsByReason[r.haltReason] ?? 0) + 1;
    if (r.config.governance) {
      s.governed++;
      s.costGoverned += r.totals.costUsd;
    } else {
      s.ungoverned++;
      s.costUngoverned += r.totals.costUsd;
    }
    for (const st of r.steps) if (st.kind === "model" || st.kind === "tool") latencies.push(st.latencyMs);
  }
  latencies.sort((a, b) => a - b);
  s.p50StepMs = pct(latencies, 50);
  s.p95StepMs = pct(latencies, 95);
  s.recent = runs
    .slice(-12)
    .reverse()
    .map((r) => ({
      id: r.id,
      scenario: r.config.scenario,
      governance: r.config.governance,
      status: r.status,
      haltReason: r.haltReason,
      costUsd: r.totals.costUsd,
      steps: r.totals.steps,
      at: r.startedAt,
    }));
  return s;
}
