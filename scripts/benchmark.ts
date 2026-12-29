import { mkdirSync, writeFileSync } from "node:fs";
process.env.HANKO_FAST = "1";
process.env.DATA_DIR = process.env.DATA_DIR || ".data-bench";

async function main() {
  const { runBenchmark } = await import("../lib/engine/benchmark");
  const b = await runBenchmark((d, t, l) => console.log(`[${d}/${t}] ${l}`));
  mkdirSync("data", { recursive: true });
  writeFileSync("data/benchmark.json", JSON.stringify(b, null, 2));
  console.log("\nscenario                 without    with      saved");
  for (const r of b.rows) {
    console.log(
      r.title.padEnd(24),
      ("$" + r.off.costUsd.toFixed(4)).padEnd(10),
      ("$" + r.on.costUsd.toFixed(4)).padEnd(9),
      r.savedPct.toFixed(1) + "%",
      `[${r.off.status}/${r.on.status}${r.on.haltReason ? ":" + r.on.haltReason : ""}]`,
    );
  }
  console.log("\ntotal", "$" + b.totalOff.toFixed(4), "->", "$" + b.totalOn.toFixed(4), b.savedPct.toFixed(1) + "% saved");
}
main();
