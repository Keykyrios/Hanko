import Link from "next/link";
import { SITE } from "@/lib/site";
import { BENCH } from "@/lib/bench";
import { usd, pct } from "@/lib/format";

export const metadata = { title: "Overview & Demo · Hanko" };

const COMPONENTS: [string, string, string, string][] = [
  ["Problem and solution overview", "Ready", "The problem page and the home page.", "/problem"],
  ["System architecture diagrams", "Ready", "System, life of a call, and delivery diagrams, with the decisions behind them.", "/architecture"],
  ["Working application", "Ready", "A real gateway: point an Anthropic client at it and calls are capped, loop-checked, masked, metered and sealed. Try it in the playground.", "/playground"],
  ["Container & health check", SITE.liveUrl ? "Live" : "Included", "Multi-stage Dockerfile and /api/health endpoint. Deployment steps are in docs/DEPLOY.md.", "/api/health"],
  ["Operational evidence", "Ready", "Health, Prometheus metrics, alert rules, benchmark with and without Hanko.", "/operate"],
  ["Source repository", "Public", "Full source, tests, CI workflow, and container configuration.", ""],
];

const DEMO = [
  ["0:00", "Problem", "Open /problem. Read the one-sentence statement and the three failure modes."],
  ["0:30", "Design", "Open /architecture. Show the system diagram and the life of one call."],
  ["1:00", "Build", "Open /playground. Send private data and show the sandbox echo with the card and email masked. Send the same request three times and show the loop block."],
  ["1:45", "Cap", "Click New run with a tiny budget and send a message. It is refused before it reaches the model. Show the curl snippet for connecting your own agent."],
  ["2:15", "Seal", "Open the run page, edit a step in the tamper box and verify. The chain breaks."],
  ["2:30", "Operate", "Open /operate. Show health, press Run the benchmark, show alert rules and the Prometheus endpoint."],
  ["3:00", "Close", "Review the known limits: JSON file store, single instance, scripted agents."],
];

export default function SubmissionPage() {
  return (
    <>
      <div className="border-b border-sumi/15 bg-gofun">
        <div className="mx-auto max-w-[1100px] px-5 py-10 md:px-10">
          <h1 className="display text-5xl md:text-6xl">Overview &amp; demo</h1>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">
            Where every piece of Hanko lives, how it is verified, and a three-minute walkthrough script.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1100px] space-y-20 px-5 py-16 md:px-10 md:py-24">
        <section>
          <h2 className="display text-4xl">System inventory</h2>
          <ul className="mt-8 divide-y divide-sumi/20 border-y border-sumi/20">
            {COMPONENTS.map(([name, status, where, href]) => (
              <li key={name} className="grid gap-2 py-5 md:grid-cols-[1.3fr_0.7fr_2fr] md:items-center">
                <span className="text-lg font-bold">{name}</span>
                <span className="font-bold text-matsuba">{status}</span>
                <span className="text-sumi-soft">
                  {where} {href && <Link href={href} className="underline">Open</Link>}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="display text-4xl">Engineering pillars</h2>
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-sumi">
                  <th className="py-3 pr-6 font-bold">Pillar</th>
                  <th className="py-3 font-bold">Evidence</th>
                </tr>
              </thead>
              <tbody className="align-top text-sumi-soft">
                <tr className="border-b border-sumi/20"><td className="py-4 pr-6 font-bold text-sumi">Design</td><td className="py-4">Three diagrams, a data model, six recorded decisions with their trade-offs, and a threat list.</td></tr>
                <tr className="border-b border-sumi/20"><td className="py-4 pr-6 font-bold text-sumi">Build</td><td className="py-4">Working gateway and UI, six failure scenarios, 22 tests (13 against a real HTTP upstream), GitHub Actions CI, and a repeatable container build.</td></tr>
                <tr className="border-b border-sumi/20"><td className="py-4 pr-6 font-bold text-sumi">Operate</td><td className="py-4">Health with a failing state, Prometheus metrics, six alert rules, JSON logs, runbook, rate limits, and a benchmark: {usd(BENCH.totalOff)} without Hanko, {usd(BENCH.totalOn)} with ({pct(BENCH.savedPct)} lower, modelled).</td></tr>
                <tr className="border-b border-sumi/20"><td className="py-4 pr-6 font-bold text-sumi">Control</td><td className="py-4">A control layer in the call path that caps spend, masks private data, gates side effects, and seals every step.</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="display text-4xl">Three-minute demo script</h2>
          <ol className="mt-8 divide-y divide-sumi/20 border-y border-sumi/20">
            {DEMO.map(([t, h, d]) => (
              <li key={t} className="grid gap-2 py-4 md:grid-cols-[80px_130px_1fr]">
                <span className="font-mono text-sumi-soft">{t}</span>
                <span className="font-bold">{h}</span>
                <span className="text-sumi-soft">{d}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-12 md:grid-cols-2">
          <div>
            <h2 className="display text-3xl">Honest limits</h2>
            <ul className="mt-5 space-y-3 text-sumi-soft">
              <li>The gateway forwards real calls, but it was tested against a local stand-in for the model provider, not the live Anthropic API. Prices are placeholders until you set HANKO_PRICES. The scenario lab uses scripted agents and a simulated model, so its costs are modelled.</li>
              <li>Runs persist in a JSON file and approvals live in memory, so use one instance.</li>
              <li>The loop guard matches identical calls only.</li>
            </ul>
          </div>
          <div>
            <h2 className="display text-3xl">Colour and type</h2>
            <p className="mt-5 text-sumi-soft">Few colours, each with one job, in the manner of Sanzo Wada&apos;s book of combinations. Names are traditional Japanese colour names; the values are adapted for screen contrast.</p>
            <ul className="mt-5 grid grid-cols-2 gap-3">
              {[
                ["Washi", "#EFE7D6", "page"],
                ["Gofun", "#FAF6EC", "panels"],
                ["Sumi", "#1C1A17", "ink and text"],
                ["Shu", "#D2411B", "the seal, one accent"],
                ["Ai", "#1D5476", "Hanko on"],
                ["Matsuba", "#3D6538", "healthy"],
                ["Kincha", "#9C6420", "waiting"],
                ["Nezumi", "#8A847B", "quiet lines"],
              ].map(([n, h, r]) => (
                <li key={n} className="flex items-center gap-3">
                  <span className="h-10 w-10 shrink-0 border border-sumi/30" style={{ background: h }} />
                  <span><b>{n}</b> <span className="font-mono text-xs">{h}</span><br /><span className="text-sm text-sumi-soft">{r}</span></span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-sumi-soft">Type: Dela Gothic One for display, Zen Kaku Gothic New for text, JetBrains Mono for data. All open licence.</p>
          </div>
        </section>
      </div>
    </>
  );
}
