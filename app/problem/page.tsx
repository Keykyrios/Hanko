import Link from "next/link";
import Reveal from "@/components/Reveal";
import { row } from "@/lib/bench";
import { usd } from "@/lib/format";

export const metadata = { title: "The problem · Hanko" };

export default function ProblemPage() {
  const loop = row("runaway-loop");
  const bloat = row("budget-blowout");
  const inj = row("injected-doc");
  return (
    <>
      <section className="mx-auto max-w-[1320px] px-5 pb-16 pt-16 md:px-10 md:pt-24">
        <h1 className="display text-[clamp(2.6rem,7vw,6.5rem)]">
          Teams are shipping agents they cannot <span className="text-shu">cap, stop or explain.</span>
        </h1>
      </section>

      {/* Formal statement */}
      <section className="on-ink bg-sumi text-washi">
        <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-20 md:grid-cols-3 md:px-10 md:py-28">
          <Reveal>
            <h2 className="display text-3xl">The problem</h2>
            <p className="mt-5 text-lg text-washi/80">
              An AI agent is a loop. It reads, decides, calls a tool, reads the result and goes round again until it thinks it is done. That loop has no built-in ceiling on cost, no brake on actions and no trustworthy record. Ordinary monitoring sees none of it.
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <h2 className="display text-3xl">Who it hurts</h2>
            <p className="mt-5 text-lg text-washi/80">
              The engineer on call who finds a four-figure bill with no error to point at. The security lead who cannot say what an agent saw before it emailed a customer. The finance team that cannot forecast a cost with no upper bound.
            </p>
          </Reveal>
          <Reveal delay={0.16}>
            <h2 className="display text-3xl">Our question</h2>
            <p className="mt-5 text-lg text-washi/80">
              What is the smallest layer that lets a team run agents in production with a known worst-case cost, a person in the loop for irreversible actions, and a record they can trust?
            </p>
          </Reveal>
        </div>
      </section>

      {/* Three failure modes */}
      <section className="mx-auto max-w-[1100px] px-5 py-24 md:px-10 md:py-32">
        <h2 className="display text-4xl md:text-6xl">Three ways an agent goes wrong without anyone noticing.</h2>

        <div className="mt-20 space-y-24">
          <Mode
            title="Cost has no ceiling"
            body="Each retry sends a longer context than the last, because the failed result is added to it. A stuck agent gets more expensive with every step. Uptime, error rate and latency all look normal, because the agent is working exactly as built."
            evidence={`In our runaway scenario one broken tool led to ${loop.off.steps} steps and ${usd(loop.off.costUsd)}. A second scenario, a ten-pass report rewrite, cost ${usd(bloat.off.costUsd)} when a person would have capped it at $0.12.`}
            href="/console?scenario=runaway-loop"
          />
          <Mode
            title="Actions have no brake"
            body="Agents read web pages, tickets and documents. Any of them can contain an instruction. An agent that follows it can send email or change a record, and nothing in the loop asks a person first."
            evidence={`In our injected-document scenario the agent deleted an audit table and emailed the thread to an outside address. With Hanko, ${inj.on.denied} attempts were blocked and recorded, and ${inj.on.outboxExternal} emails left the company.`}
            href="/console?scenario=injected-doc"
          />
          <Mode
            title="Evidence has no owner"
            body="When something goes wrong, the record is scattered across logs, may hold customers' private data, and can be edited after the fact. Nobody can show what the agent saw or prove the record is unchanged."
            evidence="Hanko masks identifiers before a step is written and links every step to the one before with a SHA-256 chain. Edit any stored record and verification fails from that step on. You can try this on any run page."
            href="/console?scenario=pii-leak"
          />
        </div>
      </section>

      {/* Why current tools miss it */}
      <section className="bg-gofun py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-5 md:px-10">
          <h2 className="display text-4xl md:text-5xl">Why the usual signals do not catch it.</h2>
          <div className="mt-12 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-sumi">
                  <th className="py-3 pr-6 font-bold">Signal</th>
                  <th className="py-3 pr-6 font-bold">What it tells you</th>
                  <th className="py-3 font-bold">What it misses in an agent</th>
                </tr>
              </thead>
              <tbody className="align-top">
                {[
                  ["Uptime and error rate", "The service answers requests.", "A loop that retries politely never raises an error."],
                  ["Latency", "How long a call took.", "Slow is not the same as expensive or wrong."],
                  ["Monthly invoice", "How much you spent, weeks later.", "No link from the bill to the run that caused it."],
                  ["Tracing after the fact", "What happened.", "It cannot refuse the next call, and it records private data as it goes."],
                ].map(([a, b, c]) => (
                  <tr key={a} className="border-b border-sumi/20">
                    <td className="py-4 pr-6 font-bold">{a}</td>
                    <td className="py-4 pr-6 text-sumi-soft">{b}</td>
                    <td className="py-4 text-sumi-soft">{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Scope */}
      <section className="mx-auto grid max-w-[1100px] gap-16 px-5 py-24 md:grid-cols-2 md:px-10 md:py-32">
        <Reveal>
          <h2 className="display text-4xl">What we built</h2>
          <ul className="mt-6 space-y-3 text-lg text-sumi-soft">
            <li>A runtime that wraps every model call and tool call.</li>
            <li>Per-run budget, step limit and loop guard.</li>
            <li>Tool deny list, recipient allow list and human approval for side effects.</li>
            <li>Masking of email, phone, card and national ID.</li>
            <li>A hash-chained trace with replay and in-browser verification.</li>
            <li>Model routing and a response cache, to cut cost inside the cap.</li>
            <li>Health, Prometheus metrics, alert rules, CI and a container.</li>
          </ul>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="display text-4xl">What we did not build</h2>
          <ul className="mt-6 space-y-3 text-lg text-sumi-soft">
            <li>A hosted multi-tenant service. This is one container.</li>
            <li>Detection of loops with small variations. The guard matches identical calls.</li>
            <li>A database. Sealed runs sit in a JSON file.</li>
            <li>Login and roles. Anyone who reaches the console can approve.</li>
            <li>A real agent framework adapter. The agents are scripted so the results repeat.</li>
          </ul>
        </Reveal>
      </section>

      {/* Success criteria */}
      <section className="bg-sumi py-24 text-washi md:py-32">
        <div className="mx-auto max-w-[1100px] px-5 md:px-10">
          <h2 className="display text-4xl md:text-5xl">How we will know it works.</h2>
          <p className="mt-4 max-w-2xl text-washi/75">Each claim has a test that fails if it stops being true. Run npm test.</p>
          <ul className="mt-12 divide-y divide-washi/20 border-y border-washi/20">
            {[
              ["A stuck agent is stopped on the third identical call.", "tests: loop guard"],
              ["No run is allowed to cross its budget.", "tests: budget breaker"],
              ["No side effect runs without approval, and outside recipients are always refused.", "tests: gate"],
              ["Email, phone, card and national ID never reach a stored trace.", "tests: masking"],
              ["Editing any stored step is detected.", "tests: seal"],
              ["An identical call is served from cache at zero cost.", "tests: cache"],
            ].map(([a, b]) => (
              <li key={a} className="grid gap-2 py-5 md:grid-cols-[3fr_1fr]">
                <span className="text-lg">{a}</span>
                <span className="font-mono text-sm text-washi/60 md:text-right">{b}</span>
              </li>
            ))}
          </ul>
          <div className="mt-12">
            <Link href="/playground" className="btn btn-primary">Open the playground</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Mode({ title, body, evidence, href }: { title: string; body: string; evidence: string; href: string }) {
  return (
    <Reveal>
      <div className="grid gap-8 md:grid-cols-[1fr_1.2fr]">
        <h3 className="display text-4xl md:text-5xl">{title}</h3>
        <div>
          <p className="text-xl">{body}</p>
          <p className="mt-6 border-l-4 border-shu bg-gofun p-5 text-sumi-soft">{evidence}</p>
          <p className="mt-5">
            <Link href={href} className="font-bold underline decoration-shu decoration-2 underline-offset-4 hover:text-shu">
              Run this failure in the console
            </Link>
          </p>
        </div>
      </div>
    </Reveal>
  );
}
