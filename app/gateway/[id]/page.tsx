import Link from "next/link";
import { notFound } from "next/navigation";
import TraceView from "@/components/TraceView";
import TamperDemo from "@/components/TamperDemo";
import { getSession } from "@/lib/gateway/store";
import { verifyChain } from "@/lib/engine/seal";
import { usd, int } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function GatewayRun({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = getSession(id);
  if (!s) notFound();
  const v = verifyChain(s.steps);
  return (
    <div className="mx-auto max-w-[1100px] px-5 py-12 md:px-10">
      <p className="font-mono text-sm text-sumi-soft">{s.id}</p>
      <h1 className="display mt-1 text-5xl md:text-6xl">Gateway run</h1>
      <p className="mt-3 text-lg">
        {s.status === "halted" ? "Halted" : "Active"} · budget {usd(s.budgetUsd)} · loop limit {s.loopLimit} · masking {s.mask === "off" ? "off" : s.mask === "both" ? "in and out" : "on what is sent"}
      </p>
      <div className="mt-8 grid grid-cols-2 gap-px border border-sumi/25 bg-sumi/25 md:grid-cols-5">
        {[
          ["Spent", usd(s.totals.costUsd)],
          ["Calls", String(s.totals.calls)],
          ["Blocked", String(s.totals.blocked)],
          ["Masked", String(s.totals.masked)],
          ["Tokens", int(s.totals.tokensIn + s.totals.tokensOut)],
        ].map(([k, val]) => (
          <div key={k} className="bg-gofun px-4 py-4">
            <p className="tnum display text-3xl">{val}</p>
            <p className="text-sm text-sumi-soft">{k}</p>
          </div>
        ))}
      </div>
      <div className={`mt-6 border-2 bg-gofun p-4 ${v.ok ? "border-matsuba" : "border-shu"}`}>
        <p className="font-bold">{v.ok ? `Chain verified on the server: ${v.checked} of ${s.steps.length} records match their seals.` : `Chain broken at step ${v.brokenAt}.`}</p>
        <p className="tnum mt-1 break-all font-mono text-xs text-sumi-soft">Run seal {s.seal}</p>
      </div>
      {s.haltMessage && <p className="mt-6 border-l-4 border-shu bg-gofun p-4 text-lg">{s.haltMessage}</p>}
      <div className="mt-8 border border-sumi/25 bg-gofun">
        <h2 className="border-b border-sumi/15 px-4 py-3 font-bold">Sealed calls</h2>
        <TraceView steps={s.steps} />
      </div>
      <div className="mt-10">
        <TamperDemo steps={s.steps} />
      </div>
      <div className="mt-10">
        <Link className="btn btn-ink" href="/playground">Back to the playground</Link>
      </div>
    </div>
  );
}
