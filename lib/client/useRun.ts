"use client";
import { useCallback, useRef, useState } from "react";
import type { HaltReason, Run, RunConfig, RunEvent, ScenarioId, Step, Totals } from "@/lib/engine/types";
import { EMPTY_TOTALS } from "@/lib/engine/types";

export interface RunState {
  phase: "idle" | "running" | "done" | "error";
  id?: string;
  steps: Step[];
  totals: Totals;
  halt?: { reason: HaltReason; message: string };
  approval?: { id: string; tool: string; summary: string; until: number };
  run?: Run;
  replay?: boolean;
  error?: string;
}

const initial: RunState = { phase: "idle", steps: [], totals: EMPTY_TOTALS };

export function useRun() {
  const [state, setState] = useState<RunState>(initial);
  const abort = useRef<AbortController | null>(null);

  const start = useCallback(async (config: Partial<RunConfig> & { scenario: ScenarioId }) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setState({ ...initial, phase: "running", replay: !!config.replayOf });
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(config),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({ error: "Request failed" }));
        setState((s) => ({ ...s, phase: "error", error: j.error ?? "Request failed" }));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i: number;
        while ((i = buf.indexOf("\n\n")) >= 0) {
          const chunk = buf.slice(0, i);
          buf = buf.slice(i + 2);
          if (!chunk.startsWith("data: ")) continue;
          const e = JSON.parse(chunk.slice(6)) as RunEvent;
          setState((s) => reduce(s, e));
        }
      }
      setState((s) => (s.phase === "running" ? { ...s, phase: "done" } : s));
    } catch (err) {
      if ((err as Error).name !== "AbortError") setState((s) => ({ ...s, phase: "error", error: "Connection lost" }));
    }
  }, []);

  const approve = useCallback(async (runId: string, yes: boolean) => {
    setState((s) => ({ ...s, approval: undefined }));
    await fetch("/api/approve", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ runId, approve: yes }),
    });
  }, []);

  const reset = useCallback(() => {
    abort.current?.abort();
    setState(initial);
  }, []);

  return { state, start, approve, reset };
}

function reduce(s: RunState, e: RunEvent): RunState {
  switch (e.type) {
    case "run_started":
      return { ...s, id: e.id };
    case "step":
      return { ...s, steps: [...s.steps, e.step], totals: e.totals };
    case "approval":
      return { ...s, approval: { id: e.id, tool: e.tool, summary: e.summary, until: Date.now() + e.expiresInMs } };
    case "halt":
      return { ...s, halt: { reason: e.reason, message: e.message } };
    case "run_finished":
      return { ...s, phase: "done", run: e.run, totals: e.run.totals, approval: undefined };
  }
}
