import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { NextSlots } from "@/components/BarberBits";
import { StyleCard } from "@/components/StyleBits";
import { ButtonLink, Heart, Lines, Reveal, Stars } from "@/components/ui";
import { styleBySlug } from "@/data/styles";
import { barber, reviews } from "@/server/data";
type P = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: P): Promise<Metadata> { const b = await barber((await params).id); return b ? { title: b.name, description: b.bio } : {}; }
export default async function Page({ params }: P) {
  const b = await barber((await params).id);
  if (!b) notFound();
  const words = await reviews(b.id), first = b.name.split(" ")[0], work = b.portfolio.flatMap((s) => styleBySlug(s) ?? []);
  return (
    <>
      <section className="grid pt-[4.5rem] lg:min-h-[100svh] lg:grid-cols-12">
        <div className="plinth relative min-h-[70svh] overflow-hidden lg:col-span-6">{b.photo && <Image src={b.photo} alt={`Portrait of ${b.name}`} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover object-bottom" />}</div>
        <div className="wrap flex flex-col justify-center py-12 lg:col-span-6">
          <Lines as="h1" lines={b.name.split(" ")} className="display display-xl !text-[clamp(2.5rem,5.6vw,6rem)]" />
          <p className="mt-5 text-lg text-silver">{b.title}. {b.years} years behind the chair.</p>
          {b.rating !== null && <p className="mt-2 text-silver"><Stars value={b.rating} /> {b.rating} from {b.reviews}{b.demo ? " sample" : ""} {b.reviews === 1 ? "review" : "reviews"}</p>}
          <p className="mt-6 max-w-xl text-xl leading-relaxed">{b.bio}</p>
          <p className="mt-6 text-gold">Known for {b.specialties.join(", ").toLowerCase()}</p>
          <div className="mt-8 max-w-xl"><NextSlots barber={b.id} first={first} /></div>
          <div className="mt-8 flex flex-wrap items-center gap-4"><ButtonLink main href={`/book?barber=${b.id}`}>Book {first}</ButtonLink><Heart kind="barber" id={b.id} name={b.name} withText /></div>
        </div>
      </section>
      {work.length > 0 && <section className="wrap section"><h2 className="display display-lg mb-10">{first}&rsquo;s cuts</h2><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{work.map((s) => <Reveal key={s.slug}><StyleCard s={s} /></Reveal>)}</div></section>}
      <section className="border-t border-iron bg-coal"><div className="wrap section">
        <h2 className="display display-lg">What people say</h2>
        {b.demo && <p className="mt-4 text-ash">These are sample reviews for this demo. Real ones replace them after approved visits.</p>}
        {words.length ? <ul className="mt-10 grid grid-cols-1 gap-10 md:grid-cols-2">{words.map((w) => <li key={w.id} className="border-l border-gold/60 pl-6"><p className="text-xl leading-snug">{w.body}</p><p className="mt-4 text-silver"><Stars value={w.rating} /> {w.name}</p></li>)}</ul> : <p className="mt-6 text-silver">No reviews yet. Clients can leave one after a finished visit.</p>}
      </div></section>
    </>
  );
}
