import { createHash } from "node:crypto";
import type { Step } from "./types";

export const GENESIS = "genesis";

export function digest(step: Omit<Step, "hash">): string {
  const material = JSON.stringify([
    step.id,
    step.agent,
    step.kind,
    step.name,
    step.input,
    step.output,
    step.model ?? "",
    step.tokensIn,
    step.tokensOut,
    step.costUsd,
    step.latencyMs,
    step.verdict,
    step.note ?? "",
    step.at,
    step.prevHash,
  ]);
  return createHash("sha256").update(material).digest("hex");
}

export function sha(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export interface Verification {
  ok: boolean;
  checked: number;
  brokenAt?: number;
}

/** Recomputes the hash chain. Any edit to a recorded step breaks it from that step onward. */
export function verifyChain(steps: Step[]): Verification {
  let prev = GENESIS;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const { hash, ...rest } = s;
    if (s.prevHash !== prev || digest(rest) !== hash) {
      return { ok: false, checked: i, brokenAt: s.id };
    }
    prev = hash;
  }
  return { ok: true, checked: steps.length };
}
