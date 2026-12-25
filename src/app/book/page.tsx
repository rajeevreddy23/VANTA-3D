import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingFlow } from "@/components/BookingFlow";
import { barbers, services } from "@/server/data";
export const metadata: Metadata = { title: "Book", description: "Pick a service, a barber and a time. It takes about a minute." };
export const dynamic = "force-dynamic";
export default async function Page() {
  const [s, b] = await Promise.all([services(), barbers()]);
  return <Suspense><BookingFlow services={s.map(({ id, name, line, minutes, price_cents }) => ({ id, name, line, minutes, price_cents }))} barbers={b.map(({ id, name, photo, specialties }) => ({ id, name, photo, known: specialties[0] ?? "" }))} /></Suspense>;
}
