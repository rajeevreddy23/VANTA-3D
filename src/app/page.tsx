import Image from "next/image";
import Link from "next/link";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Hero } from "@/components/home/Hero";
import { RoomTour } from "@/components/home/RoomTour";
import { StyleRail } from "@/components/home/StyleRail";
import { ServiceList } from "@/components/ServiceList";
import { ButtonLink, Lines, Reveal, Stars } from "@/components/ui";
import { barbers, reviews, services } from "@/server/data";

export const dynamic = "force-dynamic";
export default async function Home() {
  const [team, menu, words] = await Promise.all([barbers(), services(), reviews()]);
  return (
    <>
      <Hero />
      <StyleRail />
      <section className="bg-bone text-ink">
        <div className="wrap section grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Lines lines={["See it before", "we cut it."]} className="display display-lg" />
            <Reveal delay={0.1}>
              <p className="mt-7 max-w-[34rem] text-xl leading-relaxed text-[#3c3a36]">Pick a cut, change the colour and length, and turn the head to check the back. Or place the hair over your own photo. Your photo stays on your device while you do it.</p>
              <Link href="/studio" className="btn mt-9 bg-ink text-paper hover:bg-iron">Open the transformation studio</Link>
            </Reveal>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <BeforeAfter className="plinth aspect-[4/5] rounded-[4px]"
              before={<Image src="/looks/before.webp" alt="Before: long layers and a full beard" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-contain object-bottom" />}
              after={<div className="plinth absolute inset-0"><Image src="/looks/after.webp" alt="After: a taper fade and a short boxed beard" fill sizes="(max-width: 1024px) 100vw, 40vw" className="object-contain object-bottom" /></div>} />
          </div>
        </div>
      </section>
      <RoomTour />
      <section className="wrap section">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <Lines lines={["Services"]} className="display display-lg" />
          <Link href="/services" className="link">Everything that is included</Link>
        </div>
        <ServiceList items={menu.map(({ id, name, line, minutes, price_cents, image }) => ({ id, name, line, minutes, price_cents, image }))} />
      </section>
      <section className="border-t border-iron bg-coal">
        <div className="wrap section">
          <div className="grid grid-cols-1 gap-x-8 gap-y-6 lg:grid-cols-12">
            <Lines lines={["The people", "with the scissors"]} className="display display-lg lg:col-span-8" />
            <p className="self-end text-silver lg:col-span-4">Choose the barber as carefully as the cut. Everyone here has one thing they are known for.</p>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
            {team.map((b, i) => (
              <li key={b.id} className={i % 2 ? "lg:mt-16" : ""}>
                <Reveal delay={i * 0.06}>
                  <Link href={`/barbers/${b.id}`} className="group block">
                    <div className="plinth relative aspect-[4/5] overflow-hidden rounded-[4px]">
                      {b.photo && <Image src={b.photo} alt={`Portrait of ${b.name}`} fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover object-bottom transition-transform duration-[1.2s] ease-out group-hover:scale-[1.06]" />}
                    </div>
                    <h3 className="mt-4 text-lg font-semibold">{b.name}</h3>
                    <p className="text-silver">{b.specialties[0]}</p>
                  </Link>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {words.length > 0 && (
        <section className="wrap section">
          <Lines lines={["From the chair"]} className="display display-lg" />
          {words.some((w) => w.demo) && <p className="mt-4 text-ash">These are sample reviews for this demo. Real ones replace them after approved visits.</p>}
          <ul className="rail mt-10 gap-5 max-lg:-mx-5 max-lg:px-5">
            {words.slice(0, 6).map((w) => (
              <li key={w.id} className="flex w-[min(82vw,26rem)] shrink-0 snap-center flex-col justify-between gap-10 border-l border-gold/60 py-1 pl-6">
                <p className="text-xl leading-snug">{w.body}</p>
                <p className="text-silver"><Stars value={w.rating} /><br />{w.name}, on <Link className="link-quiet" href={`/barbers/${w.barber_id}`}>{w.barber}</Link></p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="relative overflow-clip border-t border-iron">
        <Image src="/services/premium-package.webp" alt="" fill sizes="100vw" className="object-cover object-[50%_40%] opacity-35" />
        <div className="wrap section relative">
          <Lines lines={["The chair", "is ready."]} className="display display-xl" />
          <div className="mt-10 flex flex-wrap gap-4"><ButtonLink href="/book" main>Book your experience</ButtonLink><ButtonLink href="/gallery">See the gallery</ButtonLink></div>
        </div>
      </section>
    </>
  );
}
