import type { Metadata } from "next";
import { BarberCard } from "@/components/BarberBits";
import { Lines, Reveal } from "@/components/ui";
import { barbers } from "@/server/data";
export const metadata: Metadata = { title: "Barbers", description: "Meet the four barbers at VANTA and see what each is known for." };
export const dynamic = "force-dynamic";
export default async function Page() {
  const team = await barbers();
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["Pick your", "barber"]} className="display display-xl" />
      <p className="mt-6 max-w-xl text-lg text-silver">Book by name, or let us match you with whoever is free. Move across a portrait to see their work.</p>
      <div className="mt-16 grid grid-cols-1 gap-x-8 gap-y-20 md:grid-cols-2">{team.map((b, i) => <Reveal key={b.id} className={i % 2 ? "md:mt-24" : ""}><BarberCard b={{ id: b.id, name: b.name, title: b.title, specialties: b.specialties, years: b.years, photo: b.photo, portfolio: b.portfolio, rating: b.rating, reviews: b.reviews, demo: b.demo }} /></Reveal>)}</div>
    </div>
  );
}
