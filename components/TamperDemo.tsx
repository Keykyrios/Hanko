"use client";
import { useState } from "react";
import type { Step } from "@/lib/engine/types";
import { cn } from "@/lib/utils";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Same field order as lib/engine/seal.ts, so the browser and the server agree on every hash. */
function material(s: Step): string {
  return JSON.stringify([s.id, s.agent, s.kind, s.name, s.input, s.output, s.model ?? "", s.tokensIn, s.tokensOut, s.costUsd, s.latencyMs, s.verdict, s.note ?? "", s.at, s.prevHash]);
}

export default function TamperDemo({ steps }: { steps: Step[] }) {
  const [idx, setIdx] = useState(Math.max(0, steps.findIndex((s) => s.kind === "tool")));
  const [text, setText] = useState(steps[idx]?.output ?? "");
  const [result, setResult] = useState<{ ok: boolean; at?: number; edited: boolean } | null>(null);

  async function verify() {
    let prev = "genesis";
    const edited = text !== steps[idx].output;
    for (let i = 0; i < steps.length; i++) {
      const s = i === idx ? { ...steps[i], output: text } : steps[i];
      if (s.prevHash !== prev || (await sha256(material(s))) !== steps[i].hash) {
        setResult({ ok: false, at: s.id, edited });
        return;
      }
      prev = steps[i].hash;
    }
    setResult({ ok: true, edited });
  }

  if (!steps.length) return null;

  return (
    <div className="border-2 border-sumi bg-gofun p-6">
      <h2 className="display text-3xl">Try to tamper with this run.</h2>
      <p className="mt-2 max-w-2xl text-sumi-soft">
        Pick a step, change its output, then verify. Your browser recomputes the chain with the same SHA-256 rule the server used. Nothing is saved.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-[260px_1fr]">
        <label className="block">
          <span className="text-sm font-bold">Step</span>
          <select
            className="mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-2"
            value={idx}
            onChange={(e) => {
              const i = Number(e.target.value);
              setIdx(i);
              setText(steps[i].output);
              setResult(null);
            }}
          >
            {steps.map((s, i) => (
              <option key={s.id} value={i}>
                {s.id}. {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-sm font-bold">Output of that step</span>
          <textarea className="mt-1 block w-full border-2 border-sumi bg-gofun p-3 font-mono text-sm" rows={3} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="btn btn-ink" onClick={verify}>Verify the chain</button>
        {result && (
          <p className={cn("font-bold", result.ok ? "text-matsuba" : "text-shu")} aria-live="polite">
            {result.ok
              ? result.edited
                ? "Unexpected: the edit was not detected."
                : "Chain intact. Every record matches its seal."
              : `Broken at step ${result.at}. That record no longer matches its seal, so nothing after it can be trusted.`}
          </p>
        )}
      </div>
    </div>
  );
}
