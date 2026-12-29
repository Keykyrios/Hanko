import Link from "next/link";
import HeroSeal from "@/components/HeroSeal";
import Marquee from "@/components/Marquee";
import Reveal from "@/components/Reveal";
import ConnectSnippets from "@/components/ConnectSnippets";
import MiniCompare from "@/components/MiniCompare";
import Faq from "@/components/Faq";
import Pin from "@/components/PinCta";
import { row } from "@/lib/bench";
import { usd } from "@/lib/format";

const FAQ = [
  {
    q: "Does it work with my real model and my real key?",
    a: "Yes. The gateway speaks the Anthropic Messages format. You send your own key, Hanko forwards the call, reads the real token usage from the reply, and prices it. Your key is never stored. Streaming is not supported yet.",
  },
  {
    q: "How can I try it without a key?",
    a: "Pick the sandbox model in the playground. It is a stand-in that echoes what reached it, so you can see masking and limits work. The gateway around it is the same code path as a real call.",
  },
  {
    q: "How can a run be stopped before it overspends?",
    a: "Before every call Hanko estimates the worst case: input tokens plus the max_tokens you asked for. If that could push the run past its cap, the call is refused and never sent. The cap is set when the run starts and later calls cannot raise it.",
  },
  {
    q: "What do the prices come from?",
    a: "A small table in lib/gateway/pricing.ts, which you can override with the HANKO_PRICES setting. The defaults are placeholders, so set your own contract prices before you rely on the dollar figures.",
  },
  {
    q: "What is not finished?",
    a: "No streaming, no login, runs are saved to a JSON file, and one instance only. The loop guard catches identical requests, not near-identical ones.",
  },
];

export default function Home() {
  const loop = row("runaway-loop");

  return (
    <>
      {/* Hero: editorial */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid min-h-[calc(100dvh-64px)] max-w-[1320px] items-center gap-10 px-5 py-14 md:grid-cols-[1.9fr_0.8fr] md:px-10">
          <div>
            <p className="font-medium text-sumi-soft">Hanko, an agent control layer</p>
            <h1 className="display mt-5 text-[clamp(2.4rem,5.6vw,5.8rem)]">
              Agents fail quietly.
              <br />
              <span className="text-shu">They spend loudly.</span>
            </h1>
            <p className="mt-8 max-w-xl text-xl text-sumi-soft">
              A gateway for AI agents. Point your agent at Hanko and every call is capped, loop-checked, stripped of private data and sealed in a tamper-evident record.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href="/playground" className="btn btn-primary">Open the playground</Link>
              <Link href="/problem" className="btn btn-ghost">Read the problem</Link>
            </div>
          </div>
          <div className="flex justify-center md:justify-end">
            <HeroSeal />
          </div>
        </div>
      </section>

      {/* Marquee band */}
      <Marquee items={["Retry loops", "Context bloat", "Silent wrong answers", "Unreviewed emails", "Leaked identifiers", "Hijacked by a document", "Bills nobody capped"]} />

      {/* Asymmetric split: the problem in one run */}
      <section className="mx-auto max-w-[1320px] px-5 py-24 md:px-10 md:py-36">
        <div className="grid gap-14 md:grid-cols-[5fr_7fr]">
          <Reveal>
            <h2 className="display text-5xl md:text-7xl">An ordinary bug stops. An agent keeps going.</h2>
            <p className="mt-8 max-w-md text-lg text-sumi-soft">
              A crashed service sets off an alarm. A stuck agent retries, reads more, writes more and bills for every token, while every health check stays green.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="grid gap-5 md:mt-24 md:grid-cols-2">
            <div className="border border-sumi/25 bg-gofun p-6">
              <p className="font-bold">What the dashboard shows</p>
              <ul className="mt-5 space-y-3">
                {["Service up", "Error rate 0 percent", "Latency normal", "No alerts firing"].map((t) => (
                  <li key={t} className="flex items-center gap-3">
                    <span className="h-3 w-3 shrink-0 bg-matsuba" />
                    {t}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-sumi-soft">What a typical service dashboard would show for this run.</p>
            </div>
            <div className="border-2 border-shu bg-gofun p-6">
              <p className="font-bold">What the run actually did</p>
              <p className="display tnum mt-4 text-6xl text-shu">{usd(loop.off.costUsd)}</p>
              <p className="mt-2">{loop.off.steps} steps on one broken tool, and no answer.</p>
              <p className="mt-6 text-sm text-sumi-soft">Measured from the Runaway retry loop scenario with Hanko off. Simulated agent, modelled prices.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Live demo */}
      <section className="bg-gofun py-24 md:py-32">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className="display max-w-3xl text-5xl md:text-6xl">Break it yourself.</h2>
          <p className="mt-5 max-w-2xl text-lg text-sumi-soft">
            This agent keeps retrying a tool that always times out. Run it twice, once unguarded and once with Hanko, and watch the step count and the bill.
          </p>
          <div className="mt-12">
            <MiniCompare />
          </div>
        </div>
      </section>

      {/* Connect */}
      <section className="mx-auto max-w-[1100px] px-5 py-24 md:px-10 md:py-32">
        <h2 className="display text-5xl md:text-6xl">Connect your agent in two lines.</h2>
        <p className="mt-4 max-w-2xl text-lg text-sumi-soft">Change the base URL and add a budget header. Nothing else in your agent changes.</p>
        <div className="mt-10">
          <ConnectSnippets />
        </div>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link href="/playground" className="btn btn-primary">Try it in the playground</Link>
          <Link href="/console" className="btn btn-ghost">Run the failure scenarios</Link>
        </div>
      </section>

      {/* Sticky-heading FAQ */}
      <section className="mx-auto max-w-[1320px] px-5 pb-24 md:px-10 md:pb-36">
        <div className="grid gap-12 md:grid-cols-[4fr_8fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <h2 className="display text-5xl">Questions you might ask.</h2>
            <p className="mt-5 text-sumi-soft">Straight answers, including what is not done.</p>
          </div>
          <Faq items={FAQ} />
        </div>
      </section>

      {/* Pinned CTA */}
      <Pin />
    </>
  );
}
