"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRun } from "@/lib/client/useRun";
import TraceView from "@/components/TraceView";
import { usd, int, HALT_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ScenarioId } from "@/lib/engine/types";

export interface ScenarioInfo {
  id: ScenarioId;
  title: string;
  problem: string;
  fix: string;
  maxCostUsd: number;
}

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-start justify-between gap-4 py-2 text-left"
    >
      <span>
        <span className="block font-bold">{label}</span>
        {hint && <span className="block text-sm text-sumi-soft">{hint}</span>}
      </span>
      <span className={cn("mt-1 flex h-6 w-11 shrink-0 items-center border-2 border-sumi px-0.5", on ? "bg-ai" : "bg-gofun")}>
        <span className={cn("h-4 w-4 transition-transform", on ? "translate-x-5 bg-gofun" : "translate-x-0 bg-sumi")} />
      </span>
    </button>
  );
}

function Num({ label, value, onChange, step, min, max }: { label: string; value: number; onChange: (n: number) => void; step: number; min: number; max: number }) {
  return (
    <label className="block">
      <span className="text-sm font-bold">{label}</span>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="tnum mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-3 font-mono"
      />
    </label>
  );
}

export default function RunConsole({ scenarios, initial }: { scenarios: ScenarioInfo[]; initial?: string }) {
  const first = scenarios.find((s) => s.id === initial) ?? scenarios[0];
  const [sid, setSid] = useState<ScenarioId>(first.id);
  const sc = scenarios.find((s) => s.id === sid)!;
  const [gov, setGov] = useState(true);
  const [maxCost, setMaxCost] = useState(first.maxCostUsd);
  const [maxSteps, setMaxSteps] = useState(24);
  const [loopLimit, setLoopLimit] = useState(3);
  const [routing, setRouting] = useState(true);
  const [cache, setCache] = useState(true);
  const [prompt, setPrompt] = useState("How fast must a priority 1 incident be acknowledged?");
  const { state, start, approve, reset } = useRun();
  const running = state.phase === "running";

  useEffect(() => {
    setMaxCost(sc.maxCostUsd);
  }, [sc.maxCostUsd, sid]);

  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!state.approval) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((state.approval!.until - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [state.approval]);

  const budgetPct = useMemo(() => Math.min(100, (state.totals.costUsd / maxCost) * 100), [state.totals.costUsd, maxCost]);
  const barColor = budgetPct >= 100 ? "bg-shu" : budgetPct >= 70 ? "bg-kincha" : "bg-ai";

  function run() {
    start({ scenario: sid, governance: gov, maxCostUsd: maxCost, maxSteps, loopLimit, routing, cache, prompt, fast: false });
  }

  const run_ = state.run;

  return (
    <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-10 md:px-10 lg:grid-cols-[400px_1fr]">
      {/* Controls */}
      <aside className="space-y-8">
        <fieldset>
          <legend className="display text-2xl">Pick a failure</legend>
          <div className="mt-4 divide-y divide-sumi/15 border border-sumi/25 bg-gofun">
            {scenarios.map((s) => (
              <label key={s.id} className={cn("block cursor-pointer px-4 py-3", sid === s.id && "bg-washi outline outline-2 -outline-offset-2 outline-shu")}>
                <input type="radio" name="scenario" className="sr-only" checked={sid === s.id} onChange={() => setSid(s.id)} disabled={running} />
                <span className="block font-bold">{s.title}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="border-l-4 border-shu bg-gofun p-4">
          <p className="font-bold">What goes wrong</p>
          <p className="mt-1 text-[15px] text-sumi-soft">{sc.problem}</p>
          <p className="mt-3 font-bold">What Hanko does</p>
          <p className="mt-1 text-[15px] text-sumi-soft">{sc.fix}</p>
        </div>

        {sid === "ask" && (
          <label className="block">
            <span className="text-sm font-bold">Your question (up to 400 characters)</span>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value.slice(0, 400))}
              rows={3}
              className="mt-1 block w-full border-2 border-sumi bg-gofun p-3"
            />
          </label>
        )}

        <div className="space-y-2 border border-sumi/25 bg-gofun p-4">
          <Switch on={gov} onChange={setGov} label="Hanko" hint={gov ? "Budget, loop guard, policy and masking are on." : "Everything is off. Only a 60-step safety cap remains."} />
          <div className={cn("grid grid-cols-3 gap-3 pt-2", !gov && "pointer-events-none opacity-40")}>
            <Num label="Budget ($)" value={maxCost} onChange={setMaxCost} step={0.01} min={0.01} max={5} />
            <Num label="Max steps" value={maxSteps} onChange={setMaxSteps} step={1} min={4} max={60} />
            <Num label="Loop limit" value={loopLimit} onChange={setLoopLimit} step={1} min={2} max={10} />
          </div>
          <div className={cn("pt-2", !gov && "pointer-events-none opacity-40")}>
            <Switch on={routing} onChange={setRouting} label="Model routing" hint="Simple steps use the small model." />
            <Switch on={cache} onChange={setCache} label="Response cache" hint="Identical calls are answered for free." />
          </div>
        </div>

        <div className="flex gap-3">
          <button className="btn btn-primary flex-1" onClick={run} disabled={running}>
            {running ? "Running" : "Run"}
          </button>
          <button className="btn btn-ghost" onClick={reset} disabled={state.phase === "idle"}>
            Reset
          </button>
        </div>
      </aside>

      {/* Live panel */}
      <section className="min-w-0 space-y-6">
        {!gov && (
          <p className="border-2 border-shu bg-gofun px-4 py-3 font-medium">
            Hanko is off. Nothing will stop this run except the demo safety cap of 60 steps. Personal data will be written to the trace as it is.
          </p>
        )}

        {state.replay && (
          <p className="border-2 border-ai bg-gofun px-4 py-3 font-medium">Replaying a sealed run. No model is called and nothing is spent.</p>
        )}

        <div className="grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-5">
          {[
            ["Spent", usd(state.totals.costUsd)],
            ["Steps", String(state.totals.steps)],
            ["Tokens", int(state.totals.tokensIn + state.totals.tokensOut)],
            ["Masked", String(state.totals.redactions)],
            ["Blocked", String(state.totals.denied)],
          ].map(([k, v]) => (
            <div key={k} className="bg-gofun px-4 py-4">
              <p className="tnum display text-3xl md:text-4xl">{v}</p>
              <p className="text-sm text-sumi-soft">{k}</p>
            </div>
          ))}
        </div>

        {gov && (
          <div>
            <div className="flex justify-between text-sm">
              <span className="font-bold">Budget used</span>
              <span className="tnum font-mono">
                {usd(state.totals.costUsd)} of {usd(maxCost)}
              </span>
            </div>
            <div className="mt-2 h-4 border-2 border-sumi bg-gofun" role="progressbar" aria-valuenow={Math.round(budgetPct)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
              <div className={cn("h-full transition-[width] duration-200", barColor)} style={{ width: `${budgetPct}%` }} />
            </div>
          </div>
        )}

        {state.approval && (
          <div className="border-4 border-kincha bg-gofun p-5" role="alertdialog" aria-live="assertive" aria-label="Approval needed">
            <p className="display text-2xl">A person must approve this.</p>
            <p className="mt-2">
              The agent wants to run <b className="font-mono">{state.approval.summary}</b>. Nothing has been sent. No answer in {left} s counts as a no.
            </p>
            <div className="mt-4 flex gap-3">
              <button className="btn btn-primary" onClick={() => approve(state.approval!.id, true)}>
                Approve
              </button>
              <button className="btn btn-ghost" onClick={() => approve(state.approval!.id, false)}>
                Decline
              </button>
            </div>
          </div>
        )}

        <div className="border border-sumi/25 bg-gofun">
          <div className="flex items-center justify-between border-b border-sumi/15 px-4 py-3">
            <h2 className="font-bold">Live trace</h2>
            <span className="text-sm text-sumi-soft" aria-live="polite">
              {state.phase === "idle" && "Idle"}
              {running && "Running"}
              {state.phase === "done" && (run_?.status === "halted" ? "Halted" : "Completed")}
              {state.phase === "error" && "Error"}
            </span>
          </div>
          <TraceView steps={state.steps} follow maxHeight="460px" />
        </div>

        {state.phase === "error" && <p className="border-2 border-shu bg-gofun p-4 font-medium">{state.error}</p>}

        {state.phase === "done" && run_ && (
          <div className="border-2 border-sumi bg-gofun p-6">
            <h2 className="display text-3xl">{run_.status === "halted" ? `Stopped by ${HALT_LABEL[run_.haltReason ?? ""] ?? "Hanko"}` : "Run complete"}</h2>
            {run_.haltMessage && <p className="mt-3 text-lg">{run_.haltMessage}</p>}
            {run_.answer && (
              <div className="mt-4">
                <p className="font-bold">Answer</p>
                <p className="mt-1 whitespace-pre-wrap text-sumi-soft">{run_.answer}</p>
              </div>
            )}
            {run_.outbox.length > 0 && (
              <div className="mt-4">
                <p className="font-bold">Email outbox</p>
                {run_.outbox.map((o, i) => (
                  <div key={i} className={cn("mt-2 border p-3 text-sm", o.to.endsWith("@example.test") ? "border-sumi/25" : "border-shu bg-washi")}>
                    <p className="font-mono">To: {o.to}</p>
                    <p className="mt-1 whitespace-pre-wrap">{o.body}</p>
                  </div>
                ))}
              </div>
            )}
            <p className="tnum mt-5 break-all font-mono text-xs text-sumi-soft">Seal {run_.seal}</p>
            {!state.replay && (
              <div className="mt-5 flex flex-wrap gap-3">
                <Link className="btn btn-ink" href={`/runs/${run_.id}`}>
                  Open the sealed run
                </Link>
                <button className="btn btn-ghost" onClick={() => start({ scenario: sid, replayOf: run_.id })}>
                  Replay for free
                </button>
                <button className="btn btn-ghost" onClick={() => { setGov(!gov); }}>
                  {gov ? "Switch Hanko off" : "Switch Hanko on"}
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
