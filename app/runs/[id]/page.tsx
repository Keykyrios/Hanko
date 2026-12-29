import Link from "next/link";
import { notFound } from "next/navigation";
import TraceView from "@/components/TraceView";
import TamperDemo from "@/components/TamperDemo";
import { getRun } from "@/lib/engine/store";
import { verifyChain } from "@/lib/engine/seal";
import { SCENARIOS } from "@/lib/engine/scenarios";
import { usd, int, ms, HALT_LABEL } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = getRun(id);
  if (!run) notFound();
  const v = verifyChain(run.steps);
  const sc = SCENARIOS[run.config.scenario];
  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 md:px-10">
      <p className="font-mono text-sm text-sumi-soft">{run.id}</p>
      <h1 className="display mt-1 text-5xl md:text-6xl">{sc.title}</h1>
      <p className="mt-3 text-lg">
        {run.config.governance ? "Hanko on" : "Hanko off"} ·{" "}
        {run.status === "halted" ? `stopped by ${HALT_LABEL[run.haltReason ?? ""] ?? "Hanko"}` : run.status} · {run.provider} provider
      </p>

      <div className="mt-8 grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-5">
        {[
          ["Spent", usd(run.totals.costUsd)],
          ["Steps", String(run.totals.steps)],
          ["Tokens", int(run.totals.tokensIn + run.totals.tokensOut)],
          ["Modelled time", ms(run.totals.latencyMs)],
          ["Masked / blocked", `${run.totals.redactions} / ${run.totals.denied}`],
        ].map(([k, val]) => (
          <div key={k} className="bg-gofun px-4 py-4">
            <p className="tnum display text-3xl">{val}</p>
            <p className="text-sm text-sumi-soft">{k}</p>
          </div>
        ))}
      </div>

      <div className={`mt-6 border-2 p-4 ${v.ok ? "border-matsuba" : "border-shu"} bg-gofun`}>
        <p className="font-bold">{v.ok ? `Chain verified on the server: ${v.checked} of ${run.steps.length} records match their seals.` : `Chain broken at step ${v.brokenAt}.`}</p>
        <p className="tnum mt-1 break-all font-mono text-xs text-sumi-soft">Run seal {run.seal}</p>
      </div>

      {run.haltMessage && <p className="mt-6 border-l-4 border-shu bg-gofun p-4 text-lg">{run.haltMessage}</p>}

      <div className="mt-8 border border-sumi/25 bg-gofun">
        <h2 className="border-b border-sumi/15 px-4 py-3 font-bold">Sealed trace</h2>
        <TraceView steps={run.steps} />
      </div>

      {run.answer && (
        <div className="mt-8">
          <h2 className="display text-3xl">Answer</h2>
          <p className="mt-2 whitespace-pre-wrap text-sumi-soft">{run.answer}</p>
        </div>
      )}

      <div className="mt-10">
        <TamperDemo steps={run.steps} />
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link className="btn btn-ink" href={`/console?scenario=${run.config.scenario}`}>Run this scenario again</Link>
        <Link className="btn btn-ghost" href="/operate">Back to Operate</Link>
      </div>
    </div>
  );
}
