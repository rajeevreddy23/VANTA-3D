import type { Metadata } from "next";
import Link from "next/link";
import { ClearBag, RefreshWhilePending } from "@/components/OrderBits";
import { Lines } from "@/components/ui";
import { STUDIO, money } from "@/data/studio";
import { findOrder } from "@/server/shop";
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "same-origin" };
export const dynamic = "force-dynamic";
const SAY: Record<string, [string, string]> = {
  paid: ["Thank you.", "Your payment went through and we are packing your order."], sent: ["On its way.", "Your parcel has left the studio."],
  cancelled: ["Order cancelled.", "This order was not paid in time, so nothing was charged."], "awaiting payment": ["Waiting for payment.", "Stripe has not confirmed the payment yet. This page checks again by itself."],
};
export default async function Page({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const { key } = await searchParams, o = typeof key === "string" ? await findOrder((await params).ref.toUpperCase(), key) : null;
  if (!o) return <div className="wrap pb-24 pt-32"><Lines as="h1" lines={["We cannot", "find that order"]} className="display display-lg" /><p className="mt-6 text-silver">Open it from your account, or write to {STUDIO.email}.</p><Link className="btn btn-line mt-8" href="/account">Go to your account</Link></div>;
  const [title, text] = SAY[o.status] ?? SAY["awaiting payment"], a = o.address;
  return (
    <div className="wrap pb-24 pt-32">
      {(o.status === "paid" || o.status === "sent") && <ClearBag order={o.ref} />}{o.status === "awaiting payment" && <RefreshWhilePending />}
      <Lines as="h1" lines={[title]} className="display display-lg" /><p className="mt-5 text-lg text-silver">{text}</p><p className="mt-4 text-xl">Order <strong className="text-gold">{o.ref}</strong></p>
      <dl className="mt-10 max-w-2xl border-t border-iron">{o.items.map((i) => <div key={i.product_id} className="flex justify-between gap-4 border-b border-iron py-3"><dt>{i.qty} × {i.name}</dt><dd>{money(i.price_cents * i.qty)}</dd></div>)}<div className="flex justify-between py-2 pt-4 text-silver"><dt>Shipping</dt><dd>{o.shipping_cents ? money(o.shipping_cents) : "Free"}</dd></div><div className="flex justify-between text-xl font-semibold"><dt>Total</dt><dd>{money(o.total_cents)}</dd></div></dl>
      <p className="mt-8 text-silver">Going to {o.name}, {a.street}, {a.city}, {a.state} {a.zip}</p>
      <Link className="btn btn-line mt-8" href="/shop">Back to the shop</Link>
    </div>
  );
}
