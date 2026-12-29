"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import Seal from "./Seal";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/problem", label: "Problem" },
  { href: "/playground", label: "Playground" },
  { href: "/console", label: "Scenarios" },
  { href: "/operate", label: "Operate" },
  { href: "/architecture", label: "Architecture" },
];

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-sumi/15 bg-washi">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-5 md:px-10">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <Seal size={30} />
          <span className="display text-xl">Hanko</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "py-1 text-[15px] font-medium hover:text-shu",
                path.startsWith(l.href) && "border-b-2 border-shu",
              )}
            >
              {l.label}
            </Link>
          ))}
          <Link href="/playground" className="btn btn-ink !min-h-[40px] !px-5 !text-[15px]">
            Open the playground
          </Link>
        </nav>
        <button
          className="btn btn-ghost !min-h-[40px] !px-4 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" className="border-t border-sumi/15 bg-washi px-5 pb-6 pt-3 md:hidden" aria-label="Mobile">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block border-b border-sumi/10 py-3 text-lg font-medium">
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
