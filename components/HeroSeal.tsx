"use client";
import { useEffect, useRef } from "react";
import Seal from "./Seal";
import { gsap, reducedMotion } from "@/lib/client/gsap";

/** The seal is pressed onto the page once, with a small recoil. */
export default function HeroSeal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reducedMotion() || !ref.current) return;
    const tl = gsap.timeline({ delay: 0.5 });
    tl.fromTo(ref.current, { scale: 1.55, opacity: 0, rotate: -12 }, { scale: 0.96, opacity: 1, rotate: -4, duration: 0.28, ease: "power4.in" })
      .to(ref.current, { scale: 1, duration: 0.4, ease: "elastic.out(1, 0.5)" });
    return () => {
      tl.kill();
    };
  }, []);
  return (
    <div ref={ref} className="origin-center" style={{ transform: "rotate(-4deg)" }}>
      <Seal size={360} className="h-auto w-[62vw] max-w-[380px] md:w-[24vw]" />
    </div>
  );
}
