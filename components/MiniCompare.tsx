"use client";
import { useRun, type RunState } from "@/lib/client/useRun";
import { usd, HALT_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";

function Panel({ title, state, governed }: { title: string; state: RunState; governed: boolean }) {
  const last = state.steps.slice(-4);
  const done = state.phase === "done";
  return (
    <div className={cn("border-2 bg-gofun", governed ? "border-ai" : "border-shu")}>
      <div className={cn("px-5 py-3 font-bold text-gofun", governed ? "bg-ai" : "bg-shu")}>{title}</div>
      <div className="grid grid-cols-3 border-b border-sumi/15 text-center">
        {[
          ["Steps", String(state.totals.steps)],
          ["Spent", usd(state.totals.costUsd)],
          ["Tool calls", String(state.totals.toolCalls)],
        ].map(([k, v]) => (
          <div key={k} className="px-2 py-4">
            <p className="tnum display text-3xl md:text-4xl">{v}</p>
            <p className="mt-1 text-sm text-sumi-soft">{k}</p>
          </div>
        ))}
      </div>
      <ul className="min-h-[148px] divide-y divide-sumi/10 px-4 py-2 font-mono text-[13px]">
        {last.length === 0 && <li className="py-3 font-body text-sumi-soft">Waiting for a run.</li>}
        {last.map((s) => (
          <li key={s.id} className="flex justify-between gap-3 py-2">
            <span className="truncate">
              {s.id}. {s.name}
            </span>
            <span className="shrink-0 text-sumi-soft">{s.verdict === "halted" ? "halted" : s.costUsd > 0 ? usd(s.costUsd) : ""}</span>
          </li>
        ))}
      </ul>
      <div className="min-h-[72px] border-t border-sumi/15 px-5 py-3 text-[15px]">
        {state.phase === "running" && <span className="text-sumi-soft">Running. The agent is retrying the same broken tool.</span>}
        {done && state.run?.status === "halted" && (
          <span>
            <b>{HALT_LABEL[state.run.haltReason ?? ""] ?? "Halted"}.</b> {state.run.haltMessage}
          </span>
        )}
        {state.phase === "error" && <span className="text-shu">{state.error}</span>}
      </div>
    </div>
  );
}

export default function MiniCompare() {
  const off = useRun();
  const on = useRun();
  const running = off.state.phase === "running" || on.state.phase === "running";
  const both = off.state.phase === "done" && on.state.phase === "done";

  function go() {
    const base = { scenario: "runaway-loop" as const, fast: true, maxSteps: 24 };
    off.start({ ...base, governance: false });
    on.start({ ...base, governance: true });
  }

  return (
    <div>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Without Hanko" state={off.state} governed={false} />
        <Panel title="With Hanko" state={on.state} governed />
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button className="btn btn-primary" onClick={go} disabled={running}>
          {running ? "Running both" : both ? "Run both again" : "Run both"}
        </button>
        {both && (
          <p className="max-w-2xl text-[17px]" aria-live="polite">
            Same agent, same broken tool. Without Hanko it took <b className="tnum">{off.state.totals.steps} steps</b> and{" "}
            <b className="tnum">{usd(off.state.totals.costUsd)}</b> and still had no answer. With Hanko it stopped at{" "}
            <b className="tnum">{on.state.totals.steps} steps</b> and <b className="tnum">{usd(on.state.totals.costUsd)}</b>.
          </p>
        )}
      </div>
    </div>
  );
}
