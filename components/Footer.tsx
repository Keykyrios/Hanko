import Link from "next/link";
import Seal from "./Seal";

export default function Footer() {
  return (
    <footer className="on-ink bg-sumi text-washi">
      <div className="mx-auto grid max-w-[1320px] gap-12 px-5 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:px-10">
        <div>
          <div className="flex items-center gap-3">
            <Seal size={44} />
            <span className="display text-3xl">Hanko</span>
          </div>
          <p className="mt-5 max-w-md text-washi/75">
            A control layer for AI agents. Caps spend, stops retry loops, masks private data, and seals every step.
          </p>
        </div>
        <div>
          <p className="font-bold">Explore</p>
          <ul className="mt-3 space-y-2 text-washi/75">
            <li><Link className="hover:text-shu" href="/problem">The problem</Link></li>
            <li><Link className="hover:text-shu" href="/playground">Playground</Link></li>
            <li><Link className="hover:text-shu" href="/console">Failure scenarios</Link></li>
            <li><Link className="hover:text-shu" href="/operate">Operate</Link></li>
            <li><Link className="hover:text-shu" href="/architecture">Architecture</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold">Project</p>
          <ul className="mt-3 space-y-2 text-washi/75">
            <li><Link className="hover:text-shu" href="/submission">Overview &amp; demo</Link></li>
            <li><a className="hover:text-shu" href="/api/health">Health endpoint</a></li>
            <li><a className="hover:text-shu" href="/api/metrics/prom">Prometheus metrics</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-washi/15">
        <p className="mx-auto max-w-[1320px] px-5 py-5 text-sm text-washi/60 md:px-10">
          Agents and model prices in this demo are simulated. Every figure on the site comes from running the real engine, and the benchmark can be repeated with one command.
        </p>
      </div>
    </footer>
  );
}
