"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import Seal from "./Seal";
import { gsap } from "@/lib/client/gsap";

/** Pinned closing call to action. The seal presses down as you scroll. */
export default function PinCta() {
  const root = useRef<HTMLElement>(null);
  const seal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        seal.current,
        { scale: 2.4, rotate: -18, opacity: 0.2 },
        { scale: 1, rotate: -5, opacity: 1, ease: "power2.out", scrollTrigger: { trigger: el, start: "top top", end: "+=70%", pin: true, scrub: 0.5 } },
      );
    });
    return () => mm.revert();
  }, []);
  return (
    <section ref={root} className="on-ink relative flex min-h-[100dvh] items-center overflow-hidden bg-sumi text-washi">
      <div className="mx-auto grid w-full max-w-[1320px] items-center gap-10 px-5 py-20 md:grid-cols-[1.4fr_1fr] md:px-10">
        <div>
          <h2 className="display text-[clamp(3rem,8vw,7.5rem)]">Break an agent on purpose.</h2>
          <p className="mt-6 max-w-lg text-xl text-washi/75">Send private data, repeat a request, set a tiny budget. See each one stopped before it reaches the model.</p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href="/playground" className="btn btn-primary">Open the playground</Link>
            <Link href="/architecture" className="btn btn-ghost">See the architecture</Link>
          </div>
        </div>
        <div ref={seal} className="flex justify-center" style={{ transform: "rotate(-5deg)" }}>
          <Seal size={320} className="h-auto w-[56vw] max-w-[320px]" />
        </div>
      </div>
    </section>
  );
}
