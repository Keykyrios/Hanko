import data from "@/data/benchmark.json";
import type { Benchmark, BenchRow } from "@/lib/engine/benchmark";

export const BENCH = data as unknown as Benchmark;
export const row = (id: string): BenchRow => BENCH.rows.find((r) => r.scenario === id) as BenchRow;
