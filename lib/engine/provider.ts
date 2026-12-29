import { costOf, estimateTokens, latencyOf, MODELS } from "./pricing";
import { log } from "../log";

export interface CompletionRequest {
  model: string;
  system: string;
  prompt: string;
  contextTokens: number;
  /** What the simulated provider returns. A live provider ignores it. */
  simulate: string;
  outTokens?: number;
  live?: boolean;
}

export interface Completion {
  text: string;
  tokensIn: number;
  tokensOut: number;
  latencyMs: number;
  provider: "simulated" | "anthropic";
}

export function providerMode(): "simulated" | "anthropic" {
  return process.env.ANTHROPIC_API_KEY ? "anthropic" : "simulated";
}

function simulated(req: CompletionRequest): Completion {
  const tokensOut = req.outTokens ?? estimateTokens(req.simulate);
  return {
    text: req.simulate,
    tokensIn: req.contextTokens + estimateTokens(req.system + req.prompt),
    tokensOut,
    latencyMs: latencyOf(req.model, tokensOut),
    provider: "simulated",
  };
}

async function anthropic(req: CompletionRequest): Promise<Completion> {
  const key = process.env.ANTHROPIC_API_KEY as string;
  const model = process.env.HANKO_MODEL || "claude-haiku-5-5";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30_000);
  const started = Date.now();
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: 500,
        system: req.system,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });
    if (!res.ok) throw new Error(`provider ${res.status}`);
    const data = (await res.json()) as {
      content?: { type: string; text?: string }[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = (data.content ?? []).map((c) => c.text ?? "").join("").trim();
    return {
      text: text || req.simulate,
      tokensIn: data.usage?.input_tokens ?? estimateTokens(req.system + req.prompt),
      tokensOut: data.usage?.output_tokens ?? estimateTokens(text),
      latencyMs: Date.now() - started,
      provider: "anthropic",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function complete(req: CompletionRequest): Promise<Completion> {
  if (req.live && providerMode() === "anthropic") {
    try {
      return await anthropic(req);
    } catch (err) {
      log("warn", "live provider failed, using simulated answer", { error: String(err) });
    }
  }
  return simulated(req);
}

export function priceFor(model: string, c: Completion): number {
  return costOf(model in MODELS ? model : "hanko-sim-large", c.tokensIn, c.tokensOut);
}
