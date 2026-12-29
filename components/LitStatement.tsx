"use client";
import { useEffect, useRef } from "react";
import { gsap, reducedMotion } from "@/lib/client/gsap";

export default function LitStatement({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = el.querySelectorAll<HTMLElement>("[data-w]");
    if (reducedMotion()) {
      gsap.set(words, { opacity: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { opacity: 0.16 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.12,
          scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 48%", scrub: 0.4 },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <p ref={ref} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} data-w aria-hidden className="inline-block pr-[0.28em]">
          {w}
        </span>
      ))}
    </p>
  );
}
