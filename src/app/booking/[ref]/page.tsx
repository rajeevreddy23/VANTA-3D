import type { Metadata } from "next";
import Link from "next/link";
import { ManageBooking } from "@/components/ManageBooking";
import { Lines, Notice } from "@/components/ui";
import { styleBySlug } from "@/data/styles";
import { STUDIO, clock, longDate, money } from "@/data/studio";
import { canChange, findBooking } from "@/server/booking";
export const metadata: Metadata = { title: "Your booking", robots: { index: false }, referrer: "same-origin" };
export const dynamic = "force-dynamic";
type P = { params: Promise<{ ref: string }>; searchParams: Promise<{ key?: string | string[]; new?: string }> };
export default async function Page({ params, searchParams }: P) {
  const { ref } = await params, { key, new: fresh } = await searchParams, b = typeof key === "string" ? await findBooking(ref, key) : null;
  if (!b) return <div className="wrap pb-24 pt-32"><Lines as="h1" lines={["We cannot", "find that booking"]} className="display display-lg" /><p className="mt-6 max-w-xl text-silver">Open it from your account, or use the full link you were given when you booked. You can also call {STUDIO.phone}.</p><Link className="btn btn-line mt-8" href="/account">Go to your account</Link></div>;
  const active = b.status === "confirmed", style = b.style_slug ? styleBySlug(b.style_slug) : null;
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={active ? (fresh ? ["You are", "booked in."] : ["Your booking"]) : [`This booking is ${b.status === "no-show" ? "closed" : b.status}.`]} className="display display-xl !text-[clamp(2.4rem,6vw,6rem)]" />
      <p className="mt-6 text-xl">Reference <strong className="text-gold">{b.ref}</strong></p>
      {active && fresh && <div className="mt-6 max-w-2xl"><Notice>{fresh === "mailed" ? `We sent the details to ${b.email}.` : "No email was sent, because email is not set up on this site yet. Save this page: it is how you change or cancel."}</Notice></div>}
      <dl className="mt-10 max-w-2xl border-t border-iron">{([["Service", `${b.service}, ${b.minutes} minutes`], ["Barber", b.barber], ["Time", `${longDate(b.day)} at ${clock(b.start_min)}`], ["Where", `${STUDIO.street}, ${STUDIO.city}`], ["Price", `${money(b.price_cents)}${b.offer_code ? `, with ${b.offer_code}` : ""}. Pay in the studio.`], ...(style ? [["Look", style.name]] : []), ...(b.notes ? [["Notes", b.notes]] : [])]).map(([k, v]) => <div key={k} className="grid grid-cols-[6rem_1fr] gap-4 border-b border-iron py-3"><dt className="text-ash">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>)}</dl>
      {active ? <ManageBooking code={b.ref} token={b.manage_token} service={b.service_id} barber={b.barber_id} open={canChange(b)} /> : <Link className="btn metal btn-main mt-8" href={`/book?service=${b.service_id}&barber=${b.barber_id}`}>Book again</Link>}
    </div>
  );
}
