"use client";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COLLECTIONS, STYLES, styleImage } from "@/data/styles";
import { Facts } from "./StyleBits";
import { ButtonLink, Heart, Lines } from "./ui";

export function Explorer() {
  const q = useSearchParams(), router = useRouter(), path = usePathname(), col = COLLECTIONS.find((c) => c === q.get("collection")) ?? null;
  const list = col ? STYLES.filter((s) => s.collection === col) : STYLES, [i, setI] = useState(0), sx = useRef<number | null>(null), rail = useRef<HTMLDivElement>(null);
  const at = Math.min(i, list.length - 1), s = list[at], step = (d: number) => setI((at + d + list.length) % list.length);
  useEffect(() => {
    const r = rail.current, b = r?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (r && b) r.scrollTo({ left: b.offsetLeft - r.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
  }, [i, col]);
  return (
    <div className="pt-28">
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <Lines as="h1" lines={["Hairstyles"]} className="display display-xl" />
        <div className="rail -mx-5 gap-2 px-5 md:mx-0 md:px-0" role="group" aria-label="Collection">
          {[null, ...COLLECTIONS].map((c) => <button key={c ?? "all"} type="button" aria-pressed={c === col} className="chip" onClick={() => { setI(0); router.replace(c ? `${path}?collection=${encodeURIComponent(c)}` : path, { scroll: false }); }}>{c ?? "All"}</button>)}
        </div>
      </div>
      <section aria-roledescription="carousel" aria-label="Hairstyles" className="wrap mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="plinth relative h-[56svh] min-h-[22rem] touch-pan-y overflow-hidden rounded-[4px] lg:col-span-7 lg:h-[72svh]"
          onPointerDown={(e) => { sx.current = e.clientX; }} onPointerUp={(e) => { const d = sx.current === null ? 0 : e.clientX - sx.current; sx.current = null; if (Math.abs(d) > 40) step(d < 0 ? 1 : -1); }}>
          <AnimatePresence initial={false}>
            <motion.div key={s.slug} className="absolute inset-0" initial={{ opacity: 0, x: 60, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
              <Image draggable={false} priority src={styleImage(s.slug)} alt={`${s.name}, three-quarter view`} fill sizes="(max-width: 1024px) 100vw, 58vw" className="object-contain object-bottom" />
            </motion.div>
          </AnimatePresence>
          <div className="absolute bottom-4 right-4 flex gap-2">
            <button type="button" aria-label="Previous style" onClick={() => step(-1)} className="grid size-12 place-items-center rounded-[3px] border border-paper/30 bg-ink/60 hover:border-paper">←</button>
            <button type="button" aria-label="Next style" onClick={() => step(1)} className="grid size-12 place-items-center rounded-[3px] border border-paper/30 bg-ink/60 hover:border-paper">→</button>
          </div>
        </div>
        <div className="flex flex-col lg:col-span-5" aria-live="polite">
          <div className="flex items-start justify-between gap-4"><h2 className="display display-lg">{s.name}</h2><Heart kind="style" id={s.slug} name={s.name} /></div>
          <p className="mt-4 text-lg text-silver">{s.description}</p>
          <Facts s={s} />
          <div className="mt-8 flex flex-wrap gap-3 lg:mt-auto lg:pt-8"><ButtonLink href={`/hairstyles/${s.slug}`} main>See it in 3D</ButtonLink><ButtonLink href={`/studio?style=${s.slug}`}>Try it on</ButtonLink></div>
        </div>
      </section>
      <div ref={rail} role="group" aria-label="Choose a style" className="rail relative mt-10 gap-3 px-5 pb-20 md:px-16">
        {list.map((x, n) => (
          <button key={x.slug} type="button" aria-pressed={n === at} onClick={() => setI(n)} className="group w-28 shrink-0 snap-center text-left md:w-36">
            <span className={`plinth relative block aspect-[4/5] overflow-hidden rounded-[3px] border transition-colors ${n === at ? "border-gold" : "border-transparent"}`}><Image src={styleImage(x.slug)} alt="" fill sizes="9rem" className="object-contain object-bottom transition-transform duration-700 group-hover:scale-110" /></span>
            <span className={`mt-2 block text-[0.95rem] leading-tight ${n === at ? "text-gold" : "text-silver"}`}>{x.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
