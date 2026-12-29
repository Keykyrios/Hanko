/*
  Illustrative per-million-token rates for the two simulated models.
  They sit in the range of published small and large model tiers but are not a quote.
  Edit here to match your own contract. Everything downstream reads this table.
*/
export interface ModelSpec {
  id: string;
  label: string;
  inPerM: number;
  outPerM: number;
  /** Modelled tokens per second for output. */
  tps: number;
  /** Modelled time to first token in ms. */
  ttft: number;
}

export const MODELS: Record<string, ModelSpec> = {
  "hanko-sim-large": { id: "hanko-sim-large", label: "Large", inPerM: 3.0, outPerM: 15.0, tps: 60, ttft: 900 },
  "hanko-sim-small": { id: "hanko-sim-small", label: "Small", inPerM: 0.25, outPerM: 1.25, tps: 180, ttft: 280 },
};

export function costOf(model: string, tokensIn: number, tokensOut: number): number {
  const m = MODELS[model] ?? MODELS["hanko-sim-large"];
  return (tokensIn * m.inPerM + tokensOut * m.outPerM) / 1_000_000;
}

export function latencyOf(model: string, tokensOut: number): number {
  const m = MODELS[model] ?? MODELS["hanko-sim-large"];
  return Math.round(m.ttft + (tokensOut / m.tps) * 1000);
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
