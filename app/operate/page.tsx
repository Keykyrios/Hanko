import OperateDashboard from "@/components/OperateDashboard";
import { BENCH } from "@/lib/bench";

export const metadata = { title: "Operate · Hanko" };

export default function OperatePage() {
  return (
    <>
      <div className="border-b border-sumi/15 bg-gofun">
        <div className="mx-auto max-w-[1320px] px-5 py-10 md:px-10">
          <h1 className="display text-5xl md:text-6xl">Operate</h1>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">
            Is it healthy, what has it spent, and what did Hanko stop? Every number here is read from the running server or from a benchmark you can repeat.
          </p>
        </div>
      </div>
      <OperateDashboard bundled={BENCH} />
      <section className="bg-sumi py-20 text-washi">
        <div className="mx-auto grid max-w-[1320px] gap-10 px-5 md:grid-cols-2 md:px-10">
          <div>
            <h2 className="display text-4xl">How it is operated</h2>
            <ul className="mt-6 space-y-4 text-washi/80">
              <li><b className="text-washi">Health.</b> /api/health returns 503 when the run store cannot be written, so a load balancer can pull the instance.</li>
              <li><b className="text-washi">Metrics.</b> /api/metrics/prom exposes request rate and latency histograms, process stats, spend, halts, masked identifiers and blocked actions.</li>
              <li><b className="text-washi">Alerts.</b> Six Prometheus rules in ops/alerts.yml, each linked to a section of the runbook.</li>
              <li><b className="text-washi">Logs.</b> One JSON line per event, with the run id, ready for any log shipper.</li>
              <li><b className="text-washi">Delivery.</b> GitHub Actions runs type-check, tests, benchmark and build, then builds the container image.</li>
            </ul>
          </div>
          <div>
            <h2 className="display text-4xl">Guard rails on the app itself</h2>
            <ul className="mt-6 space-y-4 text-washi/80">
              <li><b className="text-washi">Input.</b> Every field from the browser is parsed and clamped on the server. Prompts are cut at 400 characters.</li>
              <li><b className="text-washi">Rate limit.</b> 20 runs a minute per address, 3 benchmarks a minute.</li>
              <li><b className="text-washi">Headers.</b> A strict Content-Security-Policy, no framing, no sniffing.</li>
              <li><b className="text-washi">Secrets.</b> The only secret is an optional API key, read from the environment and never sent to the browser.</li>
              <li><b className="text-washi">Privacy.</b> Identifiers are masked before a step is written, so stored traces do not hold them.</li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
