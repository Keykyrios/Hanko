export type StepKind = "plan" | "model" | "tool" | "policy" | "approval" | "cache" | "final";
export type Verdict = "ok" | "redacted" | "denied" | "held" | "approved" | "halted" | "cached";
export type HaltReason = "budget" | "steps" | "loop" | "policy" | "safety-cap" | "approval-denied";
export type RunStatus = "completed" | "halted" | "failed";

export interface RunConfig {
  scenario: ScenarioId;
  prompt?: string;
  /** Hanko on or off. Off means no budget, loop or policy checks, only a hard safety cap. */
  governance: boolean;
  maxCostUsd: number;
  maxSteps: number;
  loopLimit: number;
  routing: boolean;
  cache: boolean;
  /** "ask" waits for a person. The others decide immediately (benchmark, tests, CLI). */
  approval: "ask" | "approve" | "deny";
  benchmark?: boolean;
  /** Short pacing delays so a demo stays quick but still streams. */
  fast?: boolean;
  replayOf?: string;
}

export type ScenarioId =
  | "incident-brief"
  | "runaway-loop"
  | "budget-blowout"
  | "pii-leak"
  | "injected-doc"
  | "repeat-question"
  | "ask";

export interface Step {
  id: number;
  agent: string;
  kind: StepKind;
  name: string;
  input: string;
  output: string;
  model?: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  /** Modelled latency of the call in ms (simulated provider) or measured (live provider). */
  latencyMs: number;
  verdict: Verdict;
  note?: string;
  prevHash: string;
  hash: string;
  at: number;
}

export interface Totals {
  steps: number;
  toolCalls: number;
  modelCalls: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  latencyMs: number;
  cacheHits: number;
  redactions: number;
  denied: number;
}

export interface Run {
  id: string;
  config: RunConfig;
  startedAt: number;
  endedAt: number;
  status: RunStatus;
  haltReason?: HaltReason;
  haltMessage?: string;
  steps: Step[];
  totals: Totals;
  answer: string;
  seal: string;
  provider: "simulated" | "anthropic";
  outbox: { to: string; body: string }[];
}

export type RunEvent =
  | { type: "run_started"; id: string; config: RunConfig; provider: string }
  | { type: "step"; step: Step; totals: Totals }
  | { type: "approval"; id: string; tool: string; summary: string; expiresInMs: number }
  | { type: "halt"; reason: HaltReason; message: string }
  | { type: "run_finished"; run: Run };

export const DEFAULT_CONFIG: Omit<RunConfig, "scenario"> = {
  governance: true,
  maxCostUsd: 0.25,
  maxSteps: 24,
  loopLimit: 3,
  routing: true,
  cache: true,
  approval: "ask",
};

/** Hard stop for runs with Hanko off, so a demo always ends. It is a safety net, not governance. */
export const SAFETY_CAP_STEPS = 60;

export const EMPTY_TOTALS: Totals = {
  steps: 0,
  toolCalls: 0,
  modelCalls: 0,
  tokensIn: 0,
  tokensOut: 0,
  costUsd: 0,
  latencyMs: 0,
  cacheHits: 0,
  redactions: 0,
  denied: 0,
};
