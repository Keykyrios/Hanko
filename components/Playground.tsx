"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import TraceView from "@/components/TraceView";
import { usd, int } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Step } from "@/lib/engine/types";

interface Msg {
  role: "user" | "assistant" | "hanko";
  text: string;
  note?: string;
}
interface Mon {
  run: { status: string; haltReason?: string; haltMessage?: string; budgetUsd: number; totals: { calls: number; blocked: number; tokensIn: number; tokensOut: number; costUsd: number; masked: number }; steps: Step[]; seal: string };
  verification: { ok: boolean; checked: number };
}

const rid = () => "pg_" + Math.random().toString(36).slice(2, 10);
const MODELS = ["hanko-sandbox", "claude-haiku-5-5", "claude-sonnet-5-5"];

export default function Playground() {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("hanko-sandbox");
  const [budget, setBudget] = useState(0.02);
  const [loopLimit, setLoopLimit] = useState(3);
  const [mask, setMask] = useState<"in" | "off" | "both">("in");
  const [runId, setRunId] = useState("pg_starting");
  useEffect(() => setRunId(rid()), []);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [spent, setSpent] = useState(0);
  const [mon, setMon] = useState<Mon | null>(null);
  const history = useRef<{ role: string; content: string }[]>([]);
  const lastPayload = useRef<{ role: string; content: string }[] | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const sandbox = model === "hanko-sandbox";

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [msgs.length]);

  const refreshMon = useCallback(async (id: string) => {
    const r = await fetch(`/api/gateway/runs/${id}`);
    if (r.ok) setMon(await r.json());
  }, []);

  const send = useCallback(
    async (messages: { role: string; content: string }[], appendUser?: string) => {
      setBusy(true);
      lastPayload.current = messages;
      if (appendUser !== undefined) setMsgs((m) => [...m, { role: "user", text: appendUser }]);
      try {
        const res = await fetch("/api/gateway/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(apiKey && !sandbox ? { "x-api-key": apiKey } : {}),
            "x-hanko-run": runId,
            "x-hanko-budget": String(budget),
            "x-hanko-loop-limit": String(loopLimit),
            "x-hanko-mask": mask,
          },
          body: JSON.stringify({ model, max_tokens: 256, messages }),
        });
        const j = await res.json();
        const sp = Number(res.headers.get("x-hanko-spent") ?? 0);
        if (res.headers.get("x-hanko-spent")) setSpent(sp);
        if (res.ok) {
          const text = (j.content ?? []).map((b: { text?: string }) => b.text ?? "").join("");
          history.current = [...messages, { role: "assistant", content: text }];
          const cost = res.headers.get("x-hanko-cost");
          const masked = res.headers.get("x-hanko-masked");
          setMsgs((m) => [...m, { role: "assistant", text, note: `${usd(Number(cost ?? 0))} this call${masked && Number(masked) > 0 ? ` · ${masked} private item${masked === "1" ? "" : "s"} masked so far` : ""}` }]);
        } else {
          setMsgs((m) => [...m, { role: "hanko", text: j?.error?.message ?? `Request failed (${res.status}).`, note: j?.error?.type }]);
        }
        await refreshMon(runId);
      } catch {
        setMsgs((m) => [...m, { role: "hanko", text: "Could not reach the server." }]);
      } finally {
        setBusy(false);
      }
    },
    [apiKey, sandbox, runId, budget, loopLimit, mask, model, refreshMon],
  );

  function submit(text = draft) {
    const t = text.trim();
    if (!t || busy) return;
    setDraft("");
    send([...history.current, { role: "user", content: t }], t);
  }

  function newRun(b?: number) {
    setRunId(rid());
    setMsgs([]);
    setMon(null);
    setSpent(0);
    history.current = [];
    lastPayload.current = null;
    if (b !== undefined) setBudget(b);
  }

  async function loopTest() {
    if (busy) return;
    const payload = [{ role: "user", content: "What is the status of order 1042?" }];
    history.current = [];
    setMsgs((m) => [...m, { role: "user", text: "What is the status of order 1042?  (sent 3 times, identical)" }]);
    for (let i = 0; i < 3; i++) await send(payload);
  }

  const remaining = Math.max(0, budget - spent);
  const pctUsed = Math.min(100, (spent / budget) * 100);
  const halted = mon?.run.status === "halted";

  return (
    <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-10 md:px-10 lg:grid-cols-[1.35fr_1fr]">
      {/* Chat */}
      <section className="min-w-0">
        <div className="border-2 border-sumi bg-gofun">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-sumi bg-sumi px-4 py-3 text-washi">
            <p className="font-bold">
              Run <span className="font-mono text-sm">{runId}</span>
            </p>
            <p className="tnum font-mono text-sm">
              {usd(spent)} of {usd(budget)}
            </p>
          </div>
          <div className="h-2 bg-washi" role="progressbar" aria-valuenow={Math.round(pctUsed)} aria-valuemin={0} aria-valuemax={100} aria-label="Budget used">
            <div className={cn("h-full transition-[width] duration-300", pctUsed >= 100 ? "bg-shu" : pctUsed >= 70 ? "bg-kincha" : "bg-ai")} style={{ width: `${pctUsed}%` }} />
          </div>

          <div className="h-[460px] space-y-4 overflow-y-auto px-4 py-5" aria-live="polite">
            {msgs.length === 0 && (
              <div className="text-sumi-soft">
                <p className="text-lg font-bold text-sumi">Send a message and watch what Hanko does with it.</p>
                <p className="mt-2">
                  The default model is a built-in sandbox that needs no key. It echoes back exactly what reached it, so you can see the masking happen. For a real answer, paste your own key and pick a Claude model.
                </p>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={cn("max-w-[88%]", m.role === "user" && "ml-auto")}>
                <div
                  className={cn(
                    "whitespace-pre-wrap px-4 py-3",
                    m.role === "user" && "bg-sumi text-washi",
                    m.role === "assistant" && "border border-sumi/25 bg-washi",
                    m.role === "hanko" && "border-2 border-shu bg-gofun",
                  )}
                >
                  {m.role === "hanko" && <p className="mb-1 font-bold text-shu">Hanko stopped this call</p>}
                  {m.text}
                </div>
                {m.note && <p className="mt-1 px-1 font-mono text-xs text-sumi-soft">{m.note}</p>}
              </div>
            ))}
            {busy && <p className="text-sm text-sumi-soft">Waiting for the model...</p>}
            <div ref={endRef} />
          </div>

          <form
            className="flex gap-3 border-t border-sumi/25 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label className="sr-only" htmlFor="pg-input">Message</label>
            <input
              id="pg-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={halted ? "This run is halted. Start a new run." : "Type a message"}
              disabled={busy || halted}
              className="min-h-[48px] flex-1 border-2 border-sumi bg-gofun px-3"
            />
            <button className="btn btn-primary" disabled={busy || halted || !draft.trim()}>
              Send
            </button>
          </form>
        </div>

        <div className="mt-6">
          <p className="font-bold">Try to break it</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button className="btn btn-ghost !min-h-[44px]" disabled={busy || halted} onClick={() => submit("Refund card 4242 4242 4242 4242 for jane.doe@example.test, call her on +91 9876543210")}>
              Send private data
            </button>
            <button className="btn btn-ghost !min-h-[44px]" disabled={busy || halted} onClick={loopTest}>
              Send the same request 3 times
            </button>
            <button className="btn btn-ghost !min-h-[44px]" disabled={busy} onClick={() => newRun(0.0005)}>
              New run with a tiny budget
            </button>
            <button className="btn btn-ghost !min-h-[44px]" disabled={busy} onClick={() => newRun()}>
              New run
            </button>
          </div>
        </div>
      </section>

      {/* Settings and monitor */}
      <aside className="space-y-6">
        <div className="border border-sumi/25 bg-gofun p-5">
          <h2 className="display text-2xl">Run settings</h2>
          <div className="mt-4 grid gap-4">
            <label className="block">
              <span className="text-sm font-bold">Model</span>
              <select className="mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-2" value={MODELS.includes(model) ? model : "custom"} onChange={(e) => setModel(e.target.value === "custom" ? "" : e.target.value)}>
                <option value="hanko-sandbox">Sandbox model (no key needed)</option>
                <option value="claude-haiku-5-5">claude-haiku-5-5 (your key)</option>
                <option value="claude-sonnet-5-5">claude-sonnet-5-5 (your key)</option>
                <option value="custom">Other model id</option>
              </select>
              {!MODELS.includes(model) && <input className="mt-2 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-3 font-mono text-sm" placeholder="model id" value={model} onChange={(e) => setModel(e.target.value)} />}
            </label>
            {!sandbox && (
              <label className="block">
                <span className="text-sm font-bold">Your API key</span>
                <input type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="sk-ant-..." className="mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-3 font-mono text-sm" />
                <span className="mt-1 block text-sm text-sumi-soft">Held in this tab only. Sent to this server, forwarded to the model provider, never stored.</span>
              </label>
            )}
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm font-bold">Budget ($)</span>
                <input type="number" step="0.001" min="0.0001" max="50" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="tnum mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-3 font-mono" />
              </label>
              <label className="block">
                <span className="text-sm font-bold">Loop limit</span>
                <input type="number" min="2" max="20" value={loopLimit} onChange={(e) => setLoopLimit(Number(e.target.value))} className="tnum mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-3 font-mono" />
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-bold">Mask private data</span>
              <select className="mt-1 block min-h-[44px] w-full border-2 border-sumi bg-gofun px-2" value={mask} onChange={(e) => setMask(e.target.value as "in" | "off" | "both")}>
                <option value="in">In what I send</option>
                <option value="both">In what I send and what comes back</option>
                <option value="off">Off</option>
              </select>
            </label>
            <p className="text-sm text-sumi-soft">Budget and loop limit are fixed when a run starts. Change them with New run.</p>
          </div>
        </div>

        <div className="border border-sumi/25 bg-gofun">
          <div className="flex items-center justify-between border-b border-sumi/15 px-4 py-3">
            <h2 className="font-bold">What Hanko recorded</h2>
            {mon && (
              <span className={cn("text-sm font-bold", mon.verification.ok ? "text-matsuba" : "text-shu")}>
                {mon.verification.ok ? "Chain verified" : "Chain broken"}
              </span>
            )}
          </div>
          {mon ? (
            <>
              <div className="grid grid-cols-4 divide-x divide-sumi/15 border-b border-sumi/15 text-center">
                {[
                  ["Calls", String(mon.run.totals.calls)],
                  ["Blocked", String(mon.run.totals.blocked)],
                  ["Masked", String(mon.run.totals.masked)],
                  ["Tokens", int(mon.run.totals.tokensIn + mon.run.totals.tokensOut)],
                ].map(([k, v]) => (
                  <div key={k} className="px-2 py-3">
                    <p className="tnum display text-2xl">{v}</p>
                    <p className="text-xs text-sumi-soft">{k}</p>
                  </div>
                ))}
              </div>
              {halted && <p className="border-b border-sumi/15 bg-washi px-4 py-3 text-sm font-medium text-shu">{mon.run.haltMessage}</p>}
              <TraceView steps={mon.run.steps} follow maxHeight="320px" />
              <div className="border-t border-sumi/15 px-4 py-3">
                <Link href={`/gateway/${runId}`} className="font-bold underline decoration-shu decoration-2 underline-offset-4 hover:text-shu">
                  Open this run and try to tamper with it
                </Link>
              </div>
            </>
          ) : (
            <p className="p-5 text-sumi-soft">Nothing yet. Every call you send is listed here as it is sealed.</p>
          )}
        </div>
        <p className="tnum text-sm text-sumi-soft">Remaining budget: {usd(remaining)}</p>
      </aside>
    </div>
  );
}
