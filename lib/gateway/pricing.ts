/*
  Per-million-token prices used to meter real calls. These are PLACEHOLDERS in the range of
  published model tiers. Set HANKO_PRICES to your own contract, for example:
    HANKO_PRICES='{"haiku":{"in":1,"out":5},"sonnet":{"in":3,"out":15}}'
  The key is matched as a substring of the model id. The first match wins.
*/
export interface Price {
  in: number;
  out: number;
}

const DEFAULTS: Record<string, Price> = {
  sandbox: { in: 3, out: 15 },
  haiku: { in: 1, out: 5 },
  sonnet: { in: 3, out: 15 },
  opus: { in: 5, out: 25 },
};
const FALLBACK: Price = { in: 3, out: 15 };

function table(): Record<string, Price> {
  try {
    if (process.env.HANKO_PRICES) return { ...JSON.parse(process.env.HANKO_PRICES) };
  } catch {}
  return DEFAULTS;
}

export function priceFor(model: string): Price {
  const t = table();
  const m = model.toLowerCase();
  for (const k of Object.keys(t)) if (m.includes(k)) return t[k];
  return FALLBACK;
}

export const costFor = (model: string, tokensIn: number, tokensOut: number): number => {
  const p = priceFor(model);
  return (tokensIn * p.in + tokensOut * p.out) / 1_000_000;
};

export const estTokens = (text: string) => Math.max(1, Math.ceil(text.length / 4));
