import Reveal from "@/components/Reveal";
import { SystemDiagram, LifecycleDiagram, DeployDiagram } from "@/components/Diagrams";

export const metadata = { title: "Architecture · Hanko" };

const DECISIONS = [
  ["Wrap calls instead of observing them", "Only a layer in the call path can refuse the next call. Tracing alone reports after the money is gone.", "Agents must call models and tools through the runtime."],
  ["Check the cost before the call", "The estimated cost of the next call is added to the run total first. A run can never end above its cap by more than an estimation error.", "Estimates use token counts, so they are close but not exact."],
  ["Hash-chain the trace", "A chain needs no database features and any reader can verify it in a browser.", "It detects edits. It does not stop someone deleting the whole file."],
  ["Mask before writing", "Data that is never stored cannot leak from storage.", "Pattern masking misses identifiers it has no pattern for."],
  ["Scripted agents, simulated model", "Results repeat exactly, so the benchmark is a fair before and after.", "The numbers are modelled. A live model is wired in for the Ask scenario."],
  ["One container, in-memory approvals", "Fewest moving parts to deploy and operate in two weeks.", "More than one instance needs a shared queue for approvals."],
];

export default function ArchitecturePage() {
  return (
    <>
      <div className="border-b border-sumi/15 bg-gofun">
        <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10">
          <h1 className="display text-5xl md:text-6xl">Architecture</h1>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">How the pieces fit, what happens to one call, how it ships, and why each choice was made.</p>
        </div>
      </div>

      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <h2 className="display text-4xl">System</h2>
        <p className="mt-3 max-w-2xl text-sumi-soft">Agents never talk to a model or a tool directly. Everything goes through the runtime, and every outcome is sealed and counted.</p>
        <Reveal className="mt-10 overflow-x-auto border border-sumi/25 bg-gofun p-4 md:p-8">
          <div className="min-w-[760px]"><SystemDiagram /></div>
        </Reveal>
      </section>

      <section className="bg-gofun py-16 md:py-24">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className="display text-4xl">Life of one call</h2>
          <p className="mt-3 max-w-2xl text-sumi-soft">The same path for model calls and tool calls. A refusal at step 2 or 3 stops the call before anything is spent or sent.</p>
          <Reveal className="mt-10 overflow-x-auto border border-sumi/25 bg-washi p-4 md:p-8">
            <div className="min-w-[800px]"><LifecycleDiagram /></div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <h2 className="display text-4xl">Data and the run record</h2>
        <div className="mt-8 grid gap-10 md:grid-cols-2">
          <div>
            <p className="text-lg text-sumi-soft">A run is a list of steps plus totals and a seal. A step is the unit of evidence. Its hash covers its own fields and the hash of the step before it.</p>
            <ul className="mt-6 space-y-3">
              <li><b>Run:</b> id, config, status, halt reason, totals, answer, outbox, seal.</li>
              <li><b>Step:</b> agent, kind, name, input, output, model, tokens, cost, latency, verdict, hashes.</li>
              <li><b>Totals:</b> steps, calls, tokens, cost, cache hits, masked, blocked.</li>
            </ul>
          </div>
          <div>
            <p className="text-lg text-sumi-soft">Data stays in the server. The browser receives the stream, the approval prompt and the final run.</p>
            <ul className="mt-6 space-y-3">
              <li><b>Run store:</b> up to 300 runs in memory, saved to <code className="font-mono">DATA_DIR/runs.json</code> with an atomic rename.</li>
              <li><b>Approvals:</b> held in memory and answered through <code className="font-mono">/api/approve</code>. No answer in 60 seconds is a refusal.</li>
              <li><b>Cache:</b> in-memory, keyed by model, prompt and context size.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-sumi py-16 text-washi md:py-24">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className="display text-4xl">Delivery and operations</h2>
          <p className="mt-3 max-w-2xl text-washi/75">Every push is type-checked, tested and benchmarked, then built into a small container.</p>
          <div className="mt-10 overflow-x-auto bg-gofun p-4 text-sumi md:p-8">
            <div className="min-w-[760px]"><DeployDiagram /></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-10 md:py-24">
        <h2 className="display text-4xl">Decisions and their costs</h2>
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-sumi">
                <th className="py-3 pr-6 font-bold">Decision</th>
                <th className="py-3 pr-6 font-bold">Why</th>
                <th className="py-3 font-bold">What it costs us</th>
              </tr>
            </thead>
            <tbody className="align-top">
              {DECISIONS.map(([a, b, c]) => (
                <tr key={a} className="border-b border-sumi/20">
                  <td className="py-4 pr-6 font-bold">{a}</td>
                  <td className="py-4 pr-6 text-sumi-soft">{b}</td>
                  <td className="py-4 text-sumi-soft">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-gofun py-16 md:py-24">
        <div className="mx-auto max-w-[1320px] px-5 md:px-10">
          <h2 className="display text-4xl">Threats we considered</h2>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              ["Prompt injection in a document", "Deny list and recipient allow list block the actions it asks for. Both attempts are recorded."],
              ["A runaway or looping agent", "Budget, step limit and loop guard. Without Hanko a 60-step safety cap still ends demos."],
              ["Private data in logs", "Masking runs before a step is recorded and before the answer and outbox are written."],
              ["A tampered record", "Hash chain. Any edit breaks verification from that step on."],
              ["Abuse of the public demo", "Input clamping, a 400 character prompt cap, rate limits and a strict content policy."],
              ["An approval nobody answers", "Counts as a refusal after 60 seconds, so the safe action is the default."],
            ].map(([a, b]) => (
              <li key={a} className="border border-sumi/25 bg-washi p-6">
                <p className="font-bold">{a}</p>
                <p className="mt-1 text-sumi-soft">{b}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
