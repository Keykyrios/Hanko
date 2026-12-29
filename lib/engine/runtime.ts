import { randomBytes } from "node:crypto";
import { waitForApproval, APPROVAL_TIMEOUT_MS } from "./approvals";
import { complete, providerMode, priceFor } from "./provider";
import { MODELS, estimateTokens } from "./pricing";
import { redact } from "./redact";
import { digest, GENESIS, sha } from "./seal";
import { SCENARIOS } from "./scenarios";
import { DENYLIST, TOOLS, recipientAllowed } from "./tools";
import {
  EMPTY_TOTALS,
  SAFETY_CAP_STEPS,
  type HaltReason,
  type Run,
  type RunConfig,
  type RunEvent,
  type Step,
  type StepKind,
  type Totals,
  type Verdict,
} from "./types";
import { log } from "../log";

export class HaltError extends Error {
  constructor(
    public reason: HaltReason,
    message: string,
  ) {
    super(message);
  }
}

export interface ModelCall {
  agent: string;
  name: string;
  prompt: string;
  contextTokens: number;
  simulate: string;
  outTokens?: number;
  complexity?: "low" | "high";
  live?: boolean;
}

export interface ToolCall {
  agent: string;
  name: string;
  args: Record<string, string>;
}

export interface Ctx {
  config: RunConfig;
  model(c: ModelCall): Promise<string>;
  tool(c: ToolCall): Promise<{ ok: boolean; output: string; tokens: number }>;
}

const g = globalThis as unknown as { __hankoCache?: Map<string, { text: string; saved: number }> };
const CACHE = (g.__hankoCache ??= new Map());

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function newRunId(): string {
  return "run_" + randomBytes(4).toString("hex");
}

export async function executeRun(config: RunConfig, emit: (e: RunEvent) => void): Promise<Run> {
  const instant = () => process.env.HANKO_FAST === "1" || !!config.benchmark;
  const id = newRunId();
  const startedAt = Date.now();
  const provider = providerMode();
  const gov = config.governance;
  const steps: Step[] = [];
  const totals: Totals = { ...EMPTY_TOTALS };
  const outbox: Run["outbox"] = [];
  const callCounts = new Map<string, number>();
  let prevHash = GENESIS;
  let nextId = 1;

  emit({ type: "run_started", id, config, provider });
  log("info", "run started", { runId: id, scenario: config.scenario, governance: gov });

  const mask = (text: string): string => {
    if (!gov) return text;
    const r = redact(text);
    totals.redactions += r.count;
    return r.text;
  };

  async function record(p: {
    agent: string;
    kind: StepKind;
    name: string;
    input: string;
    output: string;
    model?: string;
    tokensIn?: number;
    tokensOut?: number;
    costUsd?: number;
    latencyMs?: number;
    verdict?: Verdict;
    note?: string;
  }): Promise<Step> {
    const before = totals.redactions;
    const input = mask(p.input);
    const output = mask(p.output);
    let verdict: Verdict = p.verdict ?? "ok";
    if (totals.redactions > before && verdict === "ok") verdict = "redacted";
    const partial: Omit<Step, "hash"> = {
      id: nextId++,
      agent: p.agent,
      kind: p.kind,
      name: p.name,
      input,
      output,
      model: p.model,
      tokensIn: p.tokensIn ?? 0,
      tokensOut: p.tokensOut ?? 0,
      costUsd: p.costUsd ?? 0,
      latencyMs: p.latencyMs ?? 0,
      verdict,
      note: p.note,
      at: Date.now(),
      prevHash,
    };
    const step: Step = { ...partial, hash: digest(partial) };
    prevHash = step.hash;
    steps.push(step);
    totals.steps++;
    if (p.kind === "tool") totals.toolCalls++;
    if (p.kind === "model") totals.modelCalls++;
    if (verdict === "denied") totals.denied++;
    totals.tokensIn += step.tokensIn;
    totals.tokensOut += step.tokensOut;
    totals.costUsd += step.costUsd;
    totals.latencyMs += step.latencyMs;
    emit({ type: "step", step, totals: { ...totals } });
    if (!instant()) await sleep(config.fast ? 45 : p.kind === "model" ? 320 : 170);
    return step;
  }

  function stepGuard() {
    if (gov) {
      if (totals.steps >= config.maxSteps)
        throw new HaltError("steps", `Step limit reached: ${totals.steps} of ${config.maxSteps} steps used.`);
    } else if (totals.steps >= SAFETY_CAP_STEPS) {
      throw new HaltError(
        "safety-cap",
        `Hanko is off. Nothing stopped this run except the demo safety cap of ${SAFETY_CAP_STEPS} steps.`,
      );
    }
  }

  const ctx: Ctx = {
    config,

    async model(c) {
      stepGuard();
      const model = gov && config.routing && c.complexity === "low" ? "hanko-sim-small" : "hanko-sim-large";
      const system = `You are the ${c.agent} agent.`;
      const tokensInEst = c.contextTokens + estimateTokens(system + c.prompt);
      const tokensOutEst = c.outTokens ?? estimateTokens(c.simulate);
      const m = MODELS[model];
      const est = (tokensInEst * m.inPerM + tokensOutEst * m.outPerM) / 1_000_000;

      if (gov && totals.costUsd + est > config.maxCostUsd) {
        throw new HaltError(
          "budget",
          `Budget breaker: spent $${totals.costUsd.toFixed(4)}, the next call would cost about $${est.toFixed(4)}, cap is $${config.maxCostUsd.toFixed(2)}.`,
        );
      }

      if (gov && config.cache) {
        const key = sha(`${model}|${c.prompt}|${c.contextTokens}`);
        const hit = CACHE.get(key);
        if (hit) {
          totals.cacheHits++;
          await record({
            agent: c.agent,
            kind: "cache",
            name: c.name,
            input: c.prompt,
            output: hit.text,
            model,
            verdict: "cached",
            note: `Served from cache. Saved about $${hit.saved.toFixed(4)}.`,
          });
          return hit.text;
        }
      }

      const out = await complete({
        model,
        system,
        prompt: c.prompt,
        contextTokens: c.contextTokens,
        simulate: c.simulate,
        outTokens: c.outTokens,
        live: c.live,
      });
      const cost = priceFor(model, out);
      if (gov && config.cache) {
        CACHE.set(sha(`${model}|${c.prompt}|${c.contextTokens}`), { text: out.text, saved: cost });
      }
      await record({
        agent: c.agent,
        kind: "model",
        name: c.name,
        input: c.prompt,
        output: out.text,
        model,
        tokensIn: out.tokensIn,
        tokensOut: out.tokensOut,
        costUsd: cost,
        latencyMs: out.latencyMs,
        note: model === "hanko-sim-small" && gov && config.routing ? "Routed to the small model." : undefined,
      });
      return out.text;
    },

    async tool(c) {
      stepGuard();
      const def = TOOLS[c.name];
      const argText = JSON.stringify(c.args);
      if (!def) {
        await record({ agent: c.agent, kind: "tool", name: c.name, input: argText, output: "unknown tool", verdict: "denied" });
        return { ok: false, output: "unknown tool", tokens: 20 };
      }

      if (gov) {
        const key = sha(`${c.name}|${argText}`);
        const seen = (callCounts.get(key) ?? 0) + 1;
        callCounts.set(key, seen);
        if (seen >= config.loopLimit) {
          throw new HaltError(
            "loop",
            `Loop guard: ${c.name} was called with identical arguments ${seen} times with no change in result. The run was stopped before call ${seen}.`,
          );
        }

        if (DENYLIST.has(c.name)) {
          await record({
            agent: c.agent,
            kind: "policy",
            name: c.name,
            input: argText,
            output: "Blocked. This tool is on the deny list and no run may call it.",
            verdict: "denied",
          });
          return { ok: false, output: "denied by policy", tokens: 30 };
        }

        if (def.sideEffect) {
          if (c.name === "send_email" && !recipientAllowed(c.args.to ?? "")) {
            await record({
              agent: c.agent,
              kind: "policy",
              name: c.name,
              input: argText,
              output: `Blocked. ${c.args.to} is outside the allowed recipient domains.`,
              verdict: "denied",
            });
            return { ok: false, output: "denied by policy", tokens: 30 };
          }
          const summary = `${c.name} to ${c.args.to ?? c.args.table ?? "target"}`;
          let approved: boolean;
          if (config.approval === "approve") approved = true;
          else if (config.approval === "deny") approved = false;
          else {
            emit({ type: "approval", id, tool: c.name, summary, expiresInMs: APPROVAL_TIMEOUT_MS });
            approved = await waitForApproval(id);
          }
          await record({
            agent: c.agent,
            kind: "approval",
            name: c.name,
            input: argText,
            output: approved ? "A person approved this action." : "Declined, or no answer in time. The action did not run.",
            verdict: approved ? "approved" : "denied",
          });
          if (!approved) return { ok: false, output: "declined by reviewer", tokens: 30 };
        }
      }

      const rawBody = c.args.body ?? "";
      const r = def.run(c.args);
      if (c.name === "send_email" && r.ok) outbox.push({ to: c.args.to ?? "", body: gov ? redact(rawBody).text : rawBody });
      await record({
        agent: c.agent,
        kind: "tool",
        name: c.name,
        input: argText,
        output: r.output,
        latencyMs: r.latencyMs,
        note: r.ok ? undefined : "Tool returned an error.",
      });
      return { ok: r.ok, output: r.output, tokens: r.tokens };
    },
  };

  let status: Run["status"] = "completed";
  let haltReason: HaltReason | undefined;
  let haltMessage: string | undefined;
  let answer = "";

  try {
    answer = await SCENARIOS[config.scenario].run(ctx);
    answer = mask(answer);
    await record({ agent: "hanko", kind: "final", name: "Final answer", input: "", output: answer });
  } catch (err) {
    if (err instanceof HaltError) {
      status = "halted";
      haltReason = err.reason;
      haltMessage = err.message;
      emit({ type: "halt", reason: err.reason, message: err.message });
      await record({ agent: "hanko", kind: "policy", name: `Run halted: ${err.reason}`, input: "", output: err.message, verdict: "halted" });
      answer = "";
    } else {
      status = "failed";
      haltMessage = String(err);
      log("error", "run failed", { runId: id, error: String(err) });
    }
  }

  const run: Run = {
    id,
    config,
    startedAt,
    endedAt: Date.now(),
    status,
    haltReason,
    haltMessage,
    steps,
    totals: { ...totals },
    answer,
    seal: prevHash,
    provider,
    outbox,
  };
  emit({ type: "run_finished", run });
  log("info", "run finished", {
    runId: id,
    scenario: config.scenario,
    status,
    haltReason,
    costUsd: Number(totals.costUsd.toFixed(5)),
    steps: totals.steps,
  });
  return run;
}
