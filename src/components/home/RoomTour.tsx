"use client";
import { useScroll } from "framer-motion";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { HOTSPOTS } from "@/data/room";
import { usePhone, useReduced, useSeen, useWebGL } from "@/lib/hooks";
import { Lines } from "../ui";

const Room = dynamic(() => import("@/three/Room"), { ssr: false });
export function RoomTour() {
  const gl = useWebGL(), phone = usePhone(), reduced = useReduced(), { ref, seen, visible } = useSeen<HTMLElement>("400px");
  const [open, setOpen] = useState<string | null>(null), progress = useRef(0), { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const flat = gl === false || reduced, spot = HOTSPOTS.find((h) => h.id === open);
  useEffect(() => scrollYProgress.on("change", (v) => { progress.current = v; }), [scrollYProgress]);
  const go = (id: string) => {
    const h = HOTSPOTS.find((x) => x.id === id)!, el = ref.current;
    if (open === id) { setOpen(null); return; }
    setOpen(id);
    if (el && !flat) scrollTo({ top: el.getBoundingClientRect().top + scrollY + h.stop * (el.offsetHeight - innerHeight), behavior: "smooth" });
  };
  return (
    <section ref={ref} aria-label="A walk through the studio" className={flat ? "relative" : "relative h-[420svh]"}>
      <div className={flat ? "relative min-h-[80svh]" : "sticky top-0 h-[100svh] overflow-hidden"}>
        {flat ? <Image src="/gallery/bench.webp" alt="Clippers, scissors, a razor and a brush on the bench" fill sizes="100vw" className="object-cover opacity-60" />
          : gl && seen && <Room active={visible} light={phone} progress={progress} open={open} setOpen={(id) => (id ? go(id) : setOpen(null))} />}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#070708cc_0%,transparent_28%,transparent_62%,#070708e6_100%)]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[46%] bg-gradient-to-b from-ink via-ink/75 to-transparent md:h-[70%] md:w-[55%] md:bg-[radial-gradient(100%_80%_at_0%_10%,#070708e0,transparent)]" />
        <div className="wrap pointer-events-none absolute inset-x-0 top-24">
          <Lines lines={["Walk the room"]} className="display display-lg" />
          <p className="mt-3 max-w-sm text-silver">{flat ? "Choose anything to find out what it does." : "Keep scrolling to move through it. Tap anything with a ring."}</p>
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 pb-6 [&>*>*]:pointer-events-auto">
          <div aria-live="polite" className="wrap">
            {spot && (
              <div className="mb-4 max-w-md rounded-[4px] bg-coal/95 p-5">
                <div className="flex items-start justify-between gap-4"><h3 className="text-xl font-semibold">{spot.name}</h3><button type="button" aria-label="Close" onClick={() => setOpen(null)} className="-m-2 grid size-11 place-items-center text-2xl leading-none">×</button></div>
                <p className="mt-1 text-silver">{spot.text}</p>
                <Link href={spot.href} className="link mt-4 inline-block text-gold">{spot.link}</Link>
              </div>
            )}
          </div>
          <div className="rail gap-2 px-5 md:justify-center" role="group" aria-label="Things in the studio">
            {HOTSPOTS.map((h) => <button key={h.id} type="button" aria-pressed={open === h.id} onClick={() => go(h.id)} className="chip snap-start bg-ink/70">{h.name}</button>)}
          </div>
        </div>
      </div>
    </section>
  );
}
