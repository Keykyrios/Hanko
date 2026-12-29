import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import type { Benchmark } from "./benchmark";

const g = globalThis as unknown as { __hankoBench?: Benchmark };

export function setLatest(b: Benchmark) {
  g.__hankoBench = b;
}
export function isLive(): boolean {
  return !!g.__hankoBench;
}
/** The newest benchmark run on this server, or the committed file from `npm run benchmark`. */
export function latestBenchmark(): Benchmark | null {
  if (g.__hankoBench) return g.__hankoBench;
  const f = path.resolve("data/benchmark.json");
  try {
    if (existsSync(f)) return JSON.parse(readFileSync(f, "utf8")) as Benchmark;
  } catch {}
  return null;
}
