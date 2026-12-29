import { DEFAULT_CONFIG, type RunConfig, type ScenarioId } from "./engine/types";
import { SCENARIOS } from "./engine/scenarios";

const clamp = (n: unknown, lo: number, hi: number, d: number) => {
  const v = typeof n === "number" && Number.isFinite(n) ? n : d;
  return Math.min(hi, Math.max(lo, v));
};

/** Never trust the browser. Every field is checked and bounded. */
export function parseConfig(body: unknown): RunConfig | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const scenario = b.scenario as ScenarioId;
  if (!scenario || !(scenario in SCENARIOS)) return null;
  const sc = SCENARIOS[scenario];
  return {
    scenario,
    prompt: typeof b.prompt === "string" ? b.prompt.slice(0, 400) : undefined,
    governance: b.governance === false ? false : true,
    maxCostUsd: clamp(b.maxCostUsd, 0.01, 5, sc.defaults?.maxCostUsd ?? DEFAULT_CONFIG.maxCostUsd),
    maxSteps: Math.round(clamp(b.maxSteps, 4, 60, DEFAULT_CONFIG.maxSteps)),
    loopLimit: Math.round(clamp(b.loopLimit, 2, 10, DEFAULT_CONFIG.loopLimit)),
    routing: b.routing === false ? false : true,
    cache: b.cache === false ? false : true,
    approval: "ask",
    fast: b.fast === true,
    replayOf: typeof b.replayOf === "string" ? b.replayOf : undefined,
  };
}

const hits = new Map<string, number[]>();
export function rateLimited(ip: string, limit = Number(process.env.HANKO_RATE_LIMIT || 20)): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= limit) {
    hits.set(ip, arr);
    return true;
  }
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return false;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export const sse = (obj: unknown) => `data: ${JSON.stringify(obj)}\n\n`;
