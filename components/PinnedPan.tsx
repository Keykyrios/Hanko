"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/client/gsap";

/** Desktop: the section pins and the panels pan sideways. Phones and reduced motion: native swipe. */
export default function PinnedPan({ intro, panels }: { intro: ReactNode; panels: ReactNode[] }) {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const dist = () => Math.max(0, tr.scrollWidth - window.innerWidth);
      gsap.to(tr, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: el,
          pin: true,
          scrub: 0.6,
          start: "top top",
          end: () => "+=" + dist(),
          invalidateOnRefresh: true,
        },
      });
    });
    return () => mm.revert();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden bg-washi md:min-h-[100dvh]">
      <div
        ref={track}
        className="flex items-stretch gap-6 overflow-x-auto px-5 py-16 [scroll-snap-type:x_mandatory] md:min-h-[100dvh] md:w-max md:gap-0 md:overflow-visible md:px-0 md:py-0 md:[scroll-snap-type:none]"
      >
        <div className="flex w-[86vw] shrink-0 snap-start flex-col justify-center md:w-[42vw] md:px-14 md:pt-20 lg:px-20">{intro}</div>
        {panels.map((p, i) => (
          <div
            key={i}
            className="flex w-[86vw] shrink-0 snap-start flex-col justify-between border-l border-sumi/20 bg-gofun p-7 md:min-h-[100dvh] md:w-[38vw] md:p-12 md:pt-28"
          >
            {p}
          </div>
        ))}
      </div>
    </section>
  );
}
