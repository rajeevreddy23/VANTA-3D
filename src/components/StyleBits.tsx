import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BEARDS, COLOURS, styleImage, type Hairstyle } from "@/data/styles";
export function Facts({ s }: { s: Hairstyle }) {
  const rows: [string, ReactNode][] = [["Hair type", s.hair.join(", ")], ["Face shape", s.faces.join(", ")], ["Maintenance", `${s.maintenance}. ${s.upkeep}`], ["Styling time", `${s.minutes} minutes a day`], ["Goes with", s.beards.map((b) => BEARDS[b].name).join(", ")]];
  return <dl className="mt-7 border-t border-iron">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-iron py-3"><dt className="text-ash">{k}</dt><dd>{v}</dd></div>)}</dl>;
}
export function StyleCard({ s }: { s: Hairstyle }) {
  return (
    <Link href={`/hairstyles/${s.slug}`} className="group block">
      <span className="plinth relative block aspect-[4/5] overflow-hidden rounded-[4px]"><Image src={styleImage(s.slug)} alt={`${s.name}, front view`} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-contain object-bottom transition-transform duration-[1.2s] ease-out group-hover:scale-105" /></span>
      <span className="mt-3 block text-lg font-semibold">{s.name}</span><span className="block text-silver">{s.line}</span>
    </Link>
  );
}
export function Swatches({ value, set }: { value: string; set: (id: string) => void }) {
  return (
    <fieldset className="mt-5"><legend className="mb-2 text-ash">Colour: <span className="text-paper">{COLOURS.find((c) => c.id === value)?.name}</span></legend>
      <div className="flex flex-wrap gap-1">{COLOURS.map((c) => <button key={c.id} type="button" aria-label={c.name} aria-pressed={c.id === value} onClick={() => set(c.id)} className={`grid size-11 place-items-center rounded-full border ${c.id === value ? "border-gold" : "border-transparent"}`}><span className="size-8 rounded-full border border-white/20" style={{ background: `linear-gradient(140deg, ${c.tip}, ${c.root})` }} /></button>)}</div>
    </fieldset>
  );
}
