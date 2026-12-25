"use client";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { styleBySlug } from "@/data/styles";
import { useReduced } from "@/lib/hooks";
import { BeforeAfter } from "./BeforeAfter";
import { Lines } from "./ui";

type Shot = { id: string; title: string; category: string; image: string; before_image: string | null; style_slug: string | null; tall: boolean; kind: "photo" | "compare" | "motion" };
const fit = (s: string) => (s.startsWith("/looks/") || s.startsWith("/gallery/turn") || s.startsWith("/gallery/after") || s.startsWith("/gallery/before") ? "object-contain object-bottom" : "object-cover");
const ORDER = ["Fades", "Beards", "Classic", "Modern", "Before and after", "Videos"];
const calm = (x: Shot) => x.kind === "motion" && x.style_slug ? `/looks/${x.style_slug}-front.webp` : x.image;
export function GalleryWall({ shots }: { shots: Shot[] }) {
  const [cat, setCat] = useState<string | null>(null), [at, setAt] = useState<number | null>(null), box = useRef<HTMLDialogElement>(null), sx = useRef(0), still = useReduced();
  const cats = ORDER.filter((c) => shots.some((s) => s.category === c)), list = cat ? shots.filter((s) => s.category === cat) : shots, s = at === null ? null : list[at];
  const step = useCallback((d: number) => setAt((n) => (n === null ? n : (n + d + list.length) % list.length)), [list.length]);
  useEffect(() => { const d = box.current; if (!d) return; if (s && !d.open) d.showModal(); if (!s && d.open) d.close(); document.documentElement.style.overflow = s ? "hidden" : ""; return () => { document.documentElement.style.overflow = ""; }; }, [s]);
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["Gallery"]} className="display display-xl" />
      <p className="mt-5 max-w-xl text-lg text-silver">Every picture here is one of our own 3D renders. Client photographs go up with their permission.</p>
      <div className="rail mt-8 gap-2" role="group" aria-label="Filter">{[null, ...cats].map((c) => <button key={c ?? "all"} type="button" className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c ?? "Everything"}</button>)}</div>
      <div className="mt-8 columns-2 gap-3 md:gap-5 lg:columns-3 xl:columns-4">
        <AnimatePresence mode="popLayout">
          {list.map((x, i) => (
            <motion.button key={x.id} type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} onClick={() => setAt(i)} aria-label={`Open ${x.title}`} className={`plinth group relative mb-3 block w-full break-inside-avoid overflow-hidden rounded-[4px] text-left md:mb-5 ${x.tall ? "aspect-[3/4]" : "aspect-square"}`}>
              <Image src={still ? calm(x) : x.image} alt={x.title} fill unoptimized={(x.kind === "motion" && !still) || x.image.startsWith("/api/")} sizes="(max-width: 1024px) 50vw, 25vw" className={`${fit(x.image)} transition-transform duration-[1.2s] ease-out group-hover:scale-105`} />
              {x.kind !== "photo" && <span className="absolute left-3 top-3 bg-ink/80 px-2 py-0.5 text-[0.95rem]">{x.kind === "motion" ? "Full turn" : "Before and after"}</span>}
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent px-3 pb-3 pt-10 transition-opacity duration-300 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100">{x.title}</span>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
      {!list.length && <p className="mt-10 text-silver">Nothing here yet.</p>}
      <dialog ref={box} aria-label={s?.title ?? "Picture"} onClose={() => setAt(null)} onKeyDown={(e) => { if ((e.target as HTMLElement).tagName === "INPUT") return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-ink p-0 text-paper">
        {s && <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-3"><p aria-live="polite" className="text-lg font-semibold">{s.title}</p><button type="button" autoFocus aria-label="Close" onClick={() => setAt(null)} className="grid size-11 place-items-center text-3xl leading-none">×</button></div>
          <div className="plinth relative min-h-0 flex-1 touch-pan-y" onPointerDown={(e) => { sx.current = e.clientX; }} onPointerUp={(e) => { const d = e.clientX - sx.current; if (s.kind !== "compare" && Math.abs(d) > 50) step(d < 0 ? 1 : -1); }}>
            {s.kind === "compare" && s.before_image ? <BeforeAfter key={s.id} className="mx-auto h-full max-w-4xl" before={<div className="plinth absolute inset-0"><Image src={s.before_image} alt="Before" fill sizes="100vw" className={s.before_image.startsWith("/api/") ? "object-contain" : fit(s.before_image)} /></div>} after={<div className="plinth absolute inset-0"><Image src={s.image} alt="After" fill sizes="100vw" className={s.image.startsWith("/api/") ? "object-contain" : fit(s.image)} /></div>} />
              : <Image key={s.id} draggable={false} src={s.image} alt={s.title} fill unoptimized={s.kind === "motion" || s.image.startsWith("/api/")} sizes="100vw" className="select-none object-contain" />}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex gap-2"><button type="button" className="chip" aria-label="Previous picture" onClick={() => step(-1)}>←</button><button type="button" className="chip" aria-label="Next picture" onClick={() => step(1)}>→</button></div>
            {s.kind === "motion" && still && <p className="text-ash">This picture moves. Close it to stop.</p>}
            {s.style_slug && styleBySlug(s.style_slug) && <Link className="link" href={`/hairstyles/${s.style_slug}`}>See the {styleBySlug(s.style_slug)!.name.toLowerCase()}</Link>}
          </div>
        </div>}
      </dialog>
    </div>
  );
}
