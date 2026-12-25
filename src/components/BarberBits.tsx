"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { styleBySlug, styleImage } from "@/data/styles";
import { clock, longDate } from "@/data/studio";
import { usePhone } from "@/lib/hooks";
import { Heart, Stars } from "./ui";

export type Card = { id: string; name: string; title: string; specialties: string[]; years: number; photo: string | null; portfolio: string[]; rating: number | null; reviews: number; demo: boolean };
/** Moving across the portrait flips through the barber's work. On touch the work sits underneath. */
export function BarberCard({ b }: { b: Card }) {
  const [at, setAt] = useState(-1), phone = usePhone(), work = b.portfolio.filter((s) => styleBySlug(s)).slice(0, 4);
  return (
    <article>
      <div className="relative">
        <Link href={`/barbers/${b.id}`} aria-label={`${b.name}, profile`} className="plinth relative block aspect-[4/5] overflow-hidden rounded-[4px]"
          onPointerMove={(e) => { if (phone || !work.length) return; const r = e.currentTarget.getBoundingClientRect(); setAt(Math.min(work.length, Math.floor(((e.clientX - r.left) / r.width) * (work.length + 1))) - 1); }} onPointerLeave={() => setAt(-1)}>
          {b.photo && <Image src={b.photo} alt={`Portrait of ${b.name}`} fill sizes="(max-width: 768px) 100vw, 45vw" className={`object-cover object-bottom transition-opacity duration-300 ${at >= 0 ? "opacity-0" : ""}`} />}
          {!phone && work.map((s, i) => <Image key={s} src={styleImage(s, "side")} alt="" fill sizes="45vw" className={`object-contain object-bottom transition-opacity duration-300 ${at === i ? "" : "opacity-0"}`} />)}
          {at >= 0 && <span className="absolute bottom-4 left-4 bg-ink/80 px-2.5 py-1">{styleBySlug(work[at])?.name}</span>}
        </Link>
        <Heart kind="barber" id={b.id} name={b.name} className="absolute right-3 top-3 rounded-[3px] bg-ink/60" />
      </div>
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="display display-md"><Link href={`/barbers/${b.id}`}>{b.name}</Link></h2>{b.rating !== null && <p className="text-silver"><Stars value={b.rating} /> {b.rating} from {b.reviews}{b.demo ? " sample" : ""} {b.reviews === 1 ? "review" : "reviews"}</p>}</div>
      <p className="mt-2 text-silver">{b.title}. {b.years} years behind the chair.</p>
      <p className="mt-1 text-silver">{b.specialties.join(", ")}</p>
      {phone && <div className="rail mt-4 gap-2">{work.map((s) => <Link key={s} href={`/hairstyles/${s}`} className="plinth relative aspect-[4/5] w-24 shrink-0 snap-start overflow-hidden rounded-[3px]"><Image src={styleImage(s, "side")} alt={styleBySlug(s)!.name} fill sizes="6rem" className="object-contain object-bottom" /></Link>)}</div>}
      <div className="mt-5 flex flex-wrap gap-3"><Link className="btn btn-line btn-sm" href={`/book?barber=${b.id}`}>Book {b.name.split(" ")[0]}</Link><Link className="btn btn-sm" href={`/barbers/${b.id}`}>See the work</Link></div>
    </article>
  );
}
/** The next free times for a classic haircut, read live. */
export function NextSlots({ barber, first }: { barber: string; first: string }) {
  const [s, set] = useState<{ day: string; times: number[] } | "none" | "error" | null>(null);
  useEffect(() => {
    const c = new AbortController(), base = `/api/availability?service=classic-haircut&barber=${encodeURIComponent(barber)}`;
    (async () => {
      const a = await fetch(base, { signal: c.signal }); if (!a.ok) throw new Error();
      const { days } = (await a.json()) as { days: Record<string, number> }, day = Object.keys(days).find((d) => days[d] > 0);
      if (!day) return set("none");
      const t = await fetch(`${base}&day=${day}`, { signal: c.signal }); if (!t.ok) throw new Error();
      set({ day, times: ((await t.json()) as { times: number[] }).times });
    })().catch(() => { if (!c.signal.aborted) set("error"); });
    return () => c.abort();
  }, [barber]);
  if (!s) return <div role="status" aria-label="Loading times" className="pulse h-24 rounded-[3px] bg-coal" />;
  if (s === "none") return <p className="text-silver">{first} is fully booked for four weeks. The booking page shows later dates.</p>;
  if (s === "error") return <p className="text-silver">The diary did not load. The booking page will try again.</p>;
  const every = Math.max(1, Math.floor(s.times.length / 6));
  return (
    <div><p className="text-silver">Next free on {longDate(s.day)}</p>
      <div className="mt-3 flex flex-wrap gap-2">{s.times.filter((_, i) => i % every === 0).slice(0, 6).map((t) => <Link key={t} className="chip inline-flex items-center" href={`/book?service=classic-haircut&barber=${barber}&day=${s.day}&start=${t}`}>{clock(t)}</Link>)}</div>
    </div>
  );
}
