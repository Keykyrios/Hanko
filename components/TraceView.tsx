"use client";
import { useEffect, useRef } from "react";
import type { Step } from "@/lib/engine/types";
import { usd, int, ms } from "@/lib/format";
import { cn } from "@/lib/utils";

const KIND: Record<string, string> = {
  plan: "Plan",
  model: "Model call",
  tool: "Tool call",
  policy: "Policy check",
  approval: "Approval",
  cache: "Cache hit",
  final: "Final answer",
};

const VERDICT: Record<string, { label: string; cls: string }> = {
  ok: { label: "", cls: "" },
  redacted: { label: "Masked", cls: "bg-ai text-gofun" },
  denied: { label: "Blocked", cls: "bg-shu text-gofun" },
  held: { label: "Held", cls: "bg-kincha text-gofun" },
  approved: { label: "Approved", cls: "bg-matsuba text-gofun" },
  halted: { label: "Halted", cls: "bg-shu text-gofun" },
  cached: { label: "Cached", cls: "bg-matsuba text-gofun" },
};

const EDGE: Record<string, string> = {
  denied: "border-l-shu",
  halted: "border-l-shu",
  redacted: "border-l-ai",
  approved: "border-l-matsuba",
  cached: "border-l-matsuba",
  held: "border-l-kincha",
  ok: "border-l-nezumi/50",
};

export default function TraceView({ steps, follow = false, maxHeight }: { steps: Step[]; follow?: boolean; maxHeight?: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (follow && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [steps.length, follow]);

  if (!steps.length) return <p className="p-6 text-sumi-soft">No steps yet. Start a run and each step appears here as it happens.</p>;

  return (
    <div ref={box} className="overflow-y-auto" style={maxHeight ? { maxHeight } : undefined}>
      <ol>
        {steps.map((s) => {
          const v = VERDICT[s.verdict] ?? VERDICT.ok;
          return (
            <li key={s.id} className={cn("border-b border-sumi/10 border-l-4", EDGE[s.verdict] ?? EDGE.ok)}>
              <details>
                <summary className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-washi/70">
                  <span className="tnum w-7 shrink-0 text-right font-mono text-xs text-nezumi">{s.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold">{s.name}</span>
                    <span className="block truncate text-[13px] text-sumi-soft">
                      {s.agent} · {KIND[s.kind] ?? s.kind}
                      {s.model ? ` · ${s.model.replace("hanko-sim-", "")} model` : ""}
                    </span>
                  </span>
                  {v.label && <span className={cn("shrink-0 px-2 py-0.5 text-xs font-bold", v.cls)}>{v.label}</span>}
                  <span className="tnum w-20 shrink-0 text-right font-mono text-[13px]">{s.costUsd > 0 ? usd(s.costUsd) : ""}</span>
                </summary>
                <div className="space-y-3 bg-washi/60 px-4 py-3 text-[13px]">
                  {s.note && <p className="font-medium text-kincha">{s.note}</p>}
                  {s.input && (
                    <div>
                      <p className="font-bold">Input</p>
                      <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed">{s.input}</pre>
                    </div>
                  )}
                  <div>
                    <p className="font-bold">Output</p>
                    <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed">{s.output || "(empty)"}</pre>
                  </div>
                  <p className="tnum font-mono text-[12px] text-sumi-soft">
                    {int(s.tokensIn)} tokens in · {int(s.tokensOut)} out · {ms(s.latencyMs)} · seal {s.hash.slice(0, 12)}
                  </p>
                </div>
              </details>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
