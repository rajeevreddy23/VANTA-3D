import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Lines, Reveal } from "@/components/ui";
import { money } from "@/data/studio";
import { services } from "@/server/data";
export const metadata: Metadata = { title: "Services and prices", description: "Ten services with durations and prices in US dollars." };
export const dynamic = "force-dynamic";
export default async function Page() {
  const list = await services();
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["Services", "and prices"]} className="display display-xl" />
      <p className="mt-6 max-w-xl text-lg text-silver">Prices are in US dollars and include a consultation. You pay in the studio, after the cut.</p>
      <div className="mt-16 grid grid-cols-1 gap-x-6 gap-y-16 md:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => (
          <Reveal key={s.id} className="h-full">
            <article className="group flex h-full flex-col">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px]"><Image src={s.image} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105" /></div>
              <div className="mt-5 flex items-baseline justify-between gap-4"><h2 className="text-2xl font-semibold">{s.name}</h2><p className="text-xl">{money(s.price_cents)}</p></div>
              <p className="mt-2 text-silver">{s.description}</p>
              <ul className="mt-4 text-ash">{s.includes.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="mt-auto flex items-center justify-between pt-6"><span className="text-silver">{s.minutes} minutes</span><Link href={`/book?service=${s.id}`} aria-label={`Book ${s.name}`} className="btn btn-line btn-sm">Book now</Link></div>
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
