import RunConsole from "@/components/RunConsole";
import { SCENARIOS, SCENARIO_ORDER } from "@/lib/engine/scenarios";
import { DEFAULT_CONFIG } from "@/lib/engine/types";

export const metadata = { title: "Console · Hanko" };

export default async function ConsolePage({ searchParams }: { searchParams: Promise<{ scenario?: string }> }) {
  const sp = await searchParams;
  const scenarios = SCENARIO_ORDER.map((id) => {
    const s = SCENARIOS[id];
    return { id, title: s.title, problem: s.problem, fix: s.fix, maxCostUsd: s.defaults?.maxCostUsd ?? DEFAULT_CONFIG.maxCostUsd };
  });
  return (
    <>
      <div className="border-b border-sumi/15 bg-gofun">
        <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10">
          <h1 className="display text-5xl md:text-6xl">Console</h1>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">
            Pick a failure, run it with Hanko off, then on. The agents are scripted and the model is simulated, so every run is repeatable. The engine, the limits and the trace are real.
          </p>
        </div>
      </div>
      <RunConsole scenarios={scenarios} initial={sp.scenario} />
    </>
  );
}
