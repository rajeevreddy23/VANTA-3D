"use client";
import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/data/studio";
import { usePhone } from "@/lib/hooks";

type Item = { id: string; name: string; line: string; minutes: number; price_cents: number; image: string };
/** Hover shows the picture beside the pointer. A tap opens the row on a phone. */
export function ServiceList({ items }: { items: Item[] }) {
  const [on, setOn] = useState<string | null>(null), phone = usePhone(), y = useSpring(useMotionValue(0), { stiffness: 180, damping: 24 });
  const cur = items.find((i) => i.id === on);
  return (
    <div className="relative" onPointerMove={(e) => { if (!phone) y.set(e.clientY - e.currentTarget.getBoundingClientRect().top - 180); }} onPointerLeave={() => { if (!phone) setOn(null); }}>
      <ul className="border-t border-iron">
        {items.map((s) => (
          <li key={s.id} className="border-b border-iron" onPointerEnter={(e) => { if (e.pointerType === "mouse" && !phone) setOn(s.id); }}>
            <div className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_5rem_5rem_auto]">
              <h3 className={`display display-md transition-colors ${on && on !== s.id && !phone ? "text-ash" : ""}`}>
                {phone ? <button type="button" className="min-h-11 text-left" aria-expanded={on === s.id} onClick={() => setOn(on === s.id ? null : s.id)}>{s.name}</button> : s.name}
              </h3>
              <p className="text-silver max-md:order-3 max-md:col-span-2">{s.line}</p>
              <p className="text-silver max-md:order-4">{s.minutes} min</p>
              <p className="text-xl font-semibold max-md:order-2">{money(s.price_cents)}</p>
              <Link href={`/book?service=${s.id}`} aria-label={`Book ${s.name}`} className="btn btn-line btn-sm max-md:order-5">Book now</Link>
            </div>
            <AnimatePresence>
              {phone && on === s.id && (
                <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="relative mb-5 aspect-[4/3] overflow-hidden rounded-[4px]"><Image src={s.image} alt="" fill sizes="100vw" className="object-cover" /></div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
      <AnimatePresence>
        {!phone && cur && (
          <motion.div key={cur.id} aria-hidden style={{ y }} initial={{ opacity: 0, clipPath: "inset(50% 0 50% 0)" }} animate={{ opacity: 1, clipPath: "inset(0% 0 0% 0)" }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="pointer-events-none absolute left-[38%] top-0 z-10 h-[22.5rem] w-72 overflow-hidden rounded-[4px]">
            <Image src={cur.image} alt="" fill sizes="18rem" className="object-cover" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
