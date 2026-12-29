import { createHash } from "node:crypto";
import { redact } from "../engine/redact";
import { digest, GENESIS } from "../engine/seal";
import type { Step, Verdict } from "../engine/types";
import { log } from "../log";
import { costFor, estTokens, priceFor } from "./pricing";
import { getSession, putSession, type GwSession } from "./store";

/*
  Hanko gateway: an Anthropic Messages compatible proxy.
  Point any client at  {host}/api/gateway  instead of api.anthropic.com.
  Per run it enforces a dollar cap, a call cap and a loop guard, masks personal data
  before it leaves, meters real token usage, and seals every call in a hash chain.
*/

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const RUN_ID = /^[A-Za-z0-9_-]{4,64}$/;
const upstream = () => (process.env.HANKO_UPSTREAM || "https://api.anthropic.com").replace(/\/$/, "");

type Json = Record<string, unknown>;

function errorResponse(status: number, type: string, message: string, extra: Record<string, string> = {}, hanko: Json = {}) {
  return new Response(JSON.stringify({ type: "error", error: { type, message }, hanko }), {
    status,
    headers: { "content-type": "application/json", "x-hanko-blocked": type, ...extra },
  });
}

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((b) => {
        const blk = b as Json;
        if (blk.type === "text") return String(blk.text ?? "");
        if (blk.type === "tool_result") return textOf(blk.content);
        return "";
      })
      .join("\n");
  }
  return "";
}

function maskContent(content: unknown, acc: { n: number; kinds: Set<string> }): unknown {
  const m = (t: string) => {
    const r = redact(t);
    acc.n += r.count;
    r.kinds.forEach((k) => acc.kinds.add(k));
    return r.text;
  };
  if (typeof content === "string") return m(content);
  if (Array.isArray(content)) {
    return content.map((b) => {
      const blk = { ...(b as Json) };
      if (blk.type === "text") blk.text = m(String(blk.text ?? ""));
      if (blk.type === "tool_result") blk.content = maskContent(blk.content, acc);
      return blk;
    });
  }
  return content;
}

function seal(session: GwSession, p: { kind: Step["kind"]; name: string; input: string; output: string; model?: string; tokensIn?: number; tokensOut?: number; costUsd?: number; latencyMs?: number; verdict: Verdict; note?: string }): Step {
  const partial: Omit<Step, "hash"> = {
    id: session.steps.length + 1,
    agent: "client",
    kind: p.kind,
    name: p.name,
    input: p.input.slice(0, 1500),
    output: p.output.slice(0, 1500),
    model: p.model,
    tokensIn: p.tokensIn ?? 0,
    tokensOut: p.tokensOut ?? 0,
    costUsd: p.costUsd ?? 0,
    latencyMs: p.latencyMs ?? 0,
    verdict: p.verdict,
    note: p.note,
    at: Date.now(),
    prevHash: session.steps.length ? session.steps[session.steps.length - 1].hash : GENESIS,
  };
  const step: Step = { ...partial, hash: digest(partial) };
  session.steps.push(step);
  session.seal = step.hash;
  session.updatedAt = step.at;
  return step;
}

/** A model that needs no key, so anyone can try the gateway. The gateway logic around it is the real thing. */
function sandboxReply(masked: Json, maxTokens: number) {
  const msgs = (masked.messages as Json[]) ?? [];
  const last = textOf(msgs[msgs.length - 1]?.content).trim();
  const text =
    `Sandbox model here. This is exactly what reached me after Hanko's checks:\n\n"${last.slice(0, 600)}"\n\n` +
    `I am a stand-in, so I only echo. Use your own key and a real model id to get real answers through the same gateway.`;
  const out = Math.min(maxTokens, estTokens(text));
  return {
    id: "msg_sandbox",
    type: "message",
    role: "assistant",
    model: "hanko-sandbox",
    content: [{ type: "text", text }],
    stop_reason: "end_turn",
    usage: { input_tokens: estTokens(JSON.stringify(masked.messages ?? "") + String(masked.system ?? "")), output_tokens: out },
  };
}

export async function gatewayMessages(req: Request): Promise<Response> {
  const h = req.headers;
  let body: Json;
  try {
    body = (await req.json()) as Json;
  } catch {
    return errorResponse(400, "invalid_request_error", "Body must be JSON.");
  }
  const model = typeof body.model === "string" ? body.model : "";
  if (!model || !Array.isArray(body.messages)) return errorResponse(400, "invalid_request_error", "model and messages are required.");
  if (body.stream === true)
    return errorResponse(400, "hanko_stream_unsupported", "Streaming is not supported by this gateway yet. Send stream:false so the cost can be metered before the reply is returned.");

  const sandbox = model === "hanko-sandbox";
  const apiKey = h.get("x-api-key") || (process.env.HANKO_UPSTREAM_KEY ?? "");
  if (!sandbox && !apiKey) return errorResponse(401, "authentication_error", "Send your own key in the x-api-key header. Hanko forwards it and never stores it.");

  const runHeader = h.get("x-hanko-run") || "";
  if (runHeader && !RUN_ID.test(runHeader)) return errorResponse(400, "hanko_bad_run_id", "x-hanko-run must be 4 to 64 characters: letters, digits, dash, underscore.");
  const keyTag = sandbox ? "sandbox" : sha(apiKey).slice(0, 10);
  const runId = runHeader || `auto_${keyTag.slice(0, 8)}`;

  // Run settings are fixed when the run starts. Later calls cannot raise the cap.
  let s = getSession(runId);
  if (s && s.keyTag !== keyTag) return errorResponse(403, "hanko_run_owned", "That run id belongs to a different key.");
  if (!s) {
    const num = (v: string | null, d: number, lo: number, hi: number) => {
      const n = v === null ? d : Number(v);
      return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
    };
    const maskH = (h.get("x-hanko-mask") || "in").toLowerCase();
    s = {
      id: runId,
      keyTag,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      budgetUsd: num(h.get("x-hanko-budget"), Number(process.env.HANKO_DEFAULT_BUDGET || 0.5), 0.0001, 50),
      maxCalls: Math.round(num(h.get("x-hanko-max-calls"), 50, 1, 200)),
      loopLimit: Math.round(num(h.get("x-hanko-loop-limit"), 3, 2, 20)),
      mask: maskH === "off" ? "off" : maskH === "both" ? "both" : "in",
      sandbox,
      status: "active",
      totals: { calls: 0, blocked: 0, tokensIn: 0, tokensOut: 0, costUsd: 0, masked: 0 },
      steps: [],
      seal: GENESIS,
      loops: {},
    };
  }
  const session = s;
  const headersOut = (extra: Record<string, string> = {}) => ({
    "x-hanko-run": session.id,
    "x-hanko-spent": session.totals.costUsd.toFixed(6),
    "x-hanko-budget": session.budgetUsd.toFixed(6),
    "x-hanko-remaining": Math.max(0, session.budgetUsd - session.totals.costUsd).toFixed(6),
    "x-hanko-masked": String(session.totals.masked),
    ...extra,
  });
  const hankoInfo = () => ({ run: session.id, spentUsd: session.totals.costUsd, budgetUsd: session.budgetUsd, calls: session.totals.calls });

  // Mask first, so loop detection and the cache of what was sent work on what the model sees.
  const acc = { n: 0, kinds: new Set<string>() };
  const masked: Json = { ...body };
  if (session.mask !== "off") {
    masked.messages = (body.messages as Json[]).map((m) => ({ ...m, content: maskContent(m.content, acc) }));
    if (body.system !== undefined) masked.system = maskContent(body.system, acc);
  }
  const lastUser = textOf(([...(masked.messages as Json[])].reverse().find((m) => m.role === "user") ?? {}).content);

  const block = (status: number, type: string, message: string, reason: NonNullable<GwSession["haltReason"]>, halt = true) => {
    if (halt) {
      session.status = "halted";
      session.haltReason = reason;
      session.haltMessage = message;
    }
    session.totals.blocked++;
    seal(session, { kind: "policy", name: `Blocked: ${type}`, input: lastUser, output: message, verdict: "denied" });
    putSession(session);
    log("warn", "gateway blocked", { runId: session.id, type });
    return errorResponse(status, type, message, headersOut(), hankoInfo());
  };

  if (session.status === "halted")
    return errorResponse(429, "hanko_run_halted", session.haltMessage ?? "This run was halted.", headersOut(), hankoInfo());

  if (session.totals.calls >= session.maxCalls)
    return block(429, "hanko_call_limit", `Call limit reached: ${session.totals.calls} of ${session.maxCalls} calls used in this run.`, "calls");

  const loopKey = sha(JSON.stringify([masked.model, masked.system ?? "", masked.messages, masked.tools ?? []]));
  const seen = (session.loops[loopKey] ?? 0) + 1;
  session.loops[loopKey] = seen;
  if (seen >= session.loopLimit)
    return block(409, "hanko_loop_detected", `Loop guard: this exact request was sent ${seen} times in this run. It was stopped before call ${seen} so you do not pay for it again.`, "loop");

  const maxTokens = typeof body.max_tokens === "number" ? body.max_tokens : 1024;
  const p = priceFor(model);
  const estIn = estTokens(JSON.stringify([masked.system ?? "", masked.messages, masked.tools ?? []]));
  const worst = (estIn * p.in + maxTokens * p.out) / 1_000_000;
  if (session.totals.costUsd + worst > session.budgetUsd)
    return block(
      402,
      "hanko_budget_exceeded",
      `Budget breaker: spent $${session.totals.costUsd.toFixed(6)} of $${session.budgetUsd.toFixed(6)}. This call could cost up to $${worst.toFixed(6)} (about ${estIn} input tokens plus up to ${maxTokens} output). It was not sent.`,
      "budget",
    );

  // Forward.
  const t0 = Date.now();
  let status = 200;
  let data: Json;
  if (sandbox) {
    data = sandboxReply(masked, maxTokens);
  } else {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 60_000);
    try {
      const res = await fetch(`${upstream()}/v1/messages`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "content-type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": h.get("anthropic-version") || "2023-06-01",
          ...(h.get("anthropic-beta") ? { "anthropic-beta": h.get("anthropic-beta") as string } : {}),
        },
        body: JSON.stringify(masked),
      });
      status = res.status;
      data = (await res.json().catch(() => ({ error: "upstream returned a non-JSON body" }))) as Json;
    } catch (err) {
      session.totals.blocked++;
      seal(session, { kind: "model", name: "Upstream unreachable", input: lastUser, output: String(err), model, latencyMs: Date.now() - t0, verdict: "ok", note: "The call did not reach the model. Nothing was charged." });
      putSession(session);
      return errorResponse(502, "hanko_upstream_unreachable", "Could not reach the model provider.", headersOut(), hankoInfo());
    } finally {
      clearTimeout(timer);
    }
  }
  const latency = Date.now() - t0;

  const usage = (data.usage ?? {}) as { input_tokens?: number; output_tokens?: number };
  const ok = status >= 200 && status < 300;
  const tIn = ok ? usage.input_tokens ?? estIn : 0;
  const tOut = ok ? usage.output_tokens ?? 0 : 0;
  const cost = ok ? costFor(model, tIn, tOut) : 0;

  let outText = ok ? textOf(data.content) : JSON.stringify(data).slice(0, 400);
  if (ok && session.mask === "both") {
    const a2 = { n: 0, kinds: new Set<string>() };
    data = { ...data, content: maskContent(data.content, a2) };
    acc.n += a2.n;
    a2.kinds.forEach((k) => acc.kinds.add(k));
    outText = textOf(data.content);
  }

  session.totals.calls++;
  session.totals.tokensIn += tIn;
  session.totals.tokensOut += tOut;
  session.totals.costUsd += cost;
  session.totals.masked += acc.n;
  seal(session, {
    kind: "model",
    name: `${model}`,
    input: lastUser,
    output: outText,
    model,
    tokensIn: tIn,
    tokensOut: tOut,
    costUsd: cost,
    latencyMs: latency,
    verdict: acc.n > 0 ? "redacted" : "ok",
    note: acc.n > 0 ? `Masked ${acc.n} (${[...acc.kinds].join(", ")}) before sending.` : ok ? undefined : `Upstream returned ${status}.`,
  });
  putSession(session);
  log("info", "gateway call", { runId: session.id, model, status, costUsd: Number(cost.toFixed(6)), masked: acc.n });

  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...headersOut({ "x-hanko-cost": cost.toFixed(6) }) },
  });
}
