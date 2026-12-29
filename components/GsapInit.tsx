"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "@/lib/client/gsap";

/** Web fonts and images move the page after first paint. Refresh trigger positions once layout settles. */
export default function GsapInit() {
  const path = usePathname();
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    const t = setTimeout(refresh, 1200);
    return () => {
      window.removeEventListener("load", refresh);
      clearTimeout(t);
    };
  }, [path]);
  return null;
}
