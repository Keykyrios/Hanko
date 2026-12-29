export function usd(n: number): string {
  if (n === 0) return "$0.00";
  if (n < 0.01) return "$" + n.toFixed(4);
  if (n < 1) return "$" + n.toFixed(3);
  return "$" + n.toFixed(2);
}
export const int = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n));
export const pct = (n: number) => (n >= 99 ? n.toFixed(1) : n.toFixed(n < 10 ? 1 : 0)) + "%";
export function ms(n: number): string {
  return n >= 1000 ? (n / 1000).toFixed(1) + " s" : Math.round(n) + " ms";
}
export function ago(t: number): string {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return s + " s ago";
  if (s < 3600) return Math.round(s / 60) + " min ago";
  return Math.round(s / 3600) + " h ago";
}
export const HALT_LABEL: Record<string, string> = {
  budget: "Budget breaker",
  steps: "Step limit",
  loop: "Loop guard",
  policy: "Policy",
  "safety-cap": "Safety cap",
};
