"use client";
import { useState } from "react";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";

export default function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<string | null>("0");
  return (
    <Accordion expandedValue={open} onValueChange={(v) => setOpen(v as string | null)} className="divide-y divide-sumi/20 border-y border-sumi/20" transition={{ duration: 0.25, ease: "easeInOut" }}>
      {items.map((it, i) => (
        <AccordionItem key={i} value={String(i)}>
          <AccordionTrigger className="w-full py-5 text-left text-lg font-bold md:text-xl">
            <span className="flex items-center justify-between gap-6">
              {it.q}
              <span className="display shrink-0 text-2xl text-shu" aria-hidden>
                {open === String(i) ? "−" : "+"}
              </span>
            </span>
          </AccordionTrigger>
          <AccordionContent>
            <p className="max-w-2xl pb-6 text-sumi-soft">{it.a}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
