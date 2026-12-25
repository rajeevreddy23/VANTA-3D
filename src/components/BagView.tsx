"use client";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { STUDIO, money, productImage } from "@/data/studio";
import { send } from "@/lib/api";
import { useAccount, useBag } from "@/lib/store";
import { Qty, type Item } from "./ShopBits";
import { Button, Field, Lines, Notice } from "./ui";
const FREE = STUDIO.freeShippingFrom, SHIP = STUDIO.shipping;
export function BagView({ items, payable }: { items: Item[]; payable: boolean }) {
  const { lines, setQty } = useBag(), user = useAccount((s) => s.user), back = useSearchParams().get("cancelled"), [ready, setReady] = useState(false);
  const [f, setF] = useState({ name: "", email: "", street: "", city: "", state: "", zip: "" }), [errors, setErrors] = useState<Record<string, string>>({}), [bad, setBad] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { void Promise.resolve(useBag.persist.rehydrate()).then(() => setReady(true)); }, []);
  useEffect(() => { if (user) setF((o) => ({ ...o, name: o.name || user.name, email: o.email || user.email })); }, [user]);
  // Prices and stock come from the server, never from what the browser remembered.
  const rows = lines.flatMap((l) => { const p = items.find((i) => i.id === l.id); return p ? [{ p, qty: l.qty }] : []; }), gone = lines.filter((l) => !items.some((i) => i.id === l.id));
  const sub = rows.reduce((n, r) => n + r.p.price_cents * r.qty, 0), ship = sub >= FREE ? 0 : SHIP, short = rows.some((r) => r.qty > r.p.stock);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((o) => ({ ...o, [k]: e.target.value })); setErrors((o) => ({ ...o, [k]: "" })); };
  const pay = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setBad(""); setErrors({});
    const r = await send<{ url: string }>("/api/checkout", { ...f, items: rows.map((x) => ({ id: x.p.id, qty: x.qty })) });
    if (r.ok) { location.assign(r.data.url); return; }
    setBusy(false); setErrors(r.fields); if (!Object.keys(r.fields).length) setBad(r.error);
  };
  if (!ready) return <div className="wrap pb-24 pt-32"><div role="status" aria-label="Loading your bag" className="pulse h-64 rounded-[4px] bg-coal" /></div>;
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["Your bag"]} className="display display-lg" />
      {back && <div className="mt-6 max-w-2xl"><Notice>You left the payment page, so nothing was charged. Your bag is still here.</Notice></div>}
      {gone.map((g) => <div key={g.id} className="mt-6 max-w-2xl"><Notice bad>{g.name} is no longer sold. <button type="button" className="link" onClick={() => setQty(g.id, 0)}>Remove it</button></Notice></div>)}
      {!rows.length ? <div className="mt-8"><p className="text-lg text-silver">Nothing in it yet.</p><Link href="/shop" className="btn metal btn-main mt-6">Go to the shop</Link></div> : (
        <div className="mt-10 grid grid-cols-1 gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ul className="border-t border-iron">{rows.map(({ p, qty }) => (
              <li key={p.id} className="flex gap-5 border-b border-iron py-5">
                <Link href={`/shop/${p.id}`} aria-hidden tabIndex={-1} className="relative size-24 shrink-0 overflow-hidden rounded-[3px] bg-coal"><Image src={productImage(p)} alt="" fill unoptimized={productImage(p).startsWith("/api/")} sizes="6rem" className="object-cover" /></Link>
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3"><div><Link href={`/shop/${p.id}`} className="text-lg font-semibold">{p.name}</Link><p className="text-silver">{money(p.price_cents)} each</p>{qty > p.stock && <p className="text-rust">{p.stock ? `Only ${p.stock} left. Lower the quantity.` : "Sold out. Remove it to continue."}</p>}</div>
                  <div className="flex items-center gap-4"><Qty value={qty} set={(n) => setQty(p.id, n)} max={Math.min(10, Math.max(1, p.stock))} name={p.name} /><button type="button" className="link min-h-11" aria-label={`Remove ${p.name}`} onClick={() => setQty(p.id, 0)}>Remove</button></div></div>
              </li>))}</ul>
            <dl className="ml-auto mt-6 grid max-w-xs grid-cols-[1fr_auto] gap-y-2"><dt className="text-silver">Subtotal</dt><dd>{money(sub)}</dd><dt className="text-silver">Shipping</dt><dd>{ship ? money(ship) : "Free"}</dd><dt className="mt-2 text-xl font-semibold">Total</dt><dd className="mt-2 text-xl font-semibold">{money(sub + ship)}</dd></dl>
            {ship > 0 && <p className="mt-2 text-right text-ash">{money(FREE - sub)} more for free shipping.</p>}
          </div>
          <form noValidate onSubmit={pay} className="grid h-fit gap-5 sm:grid-cols-6 lg:col-span-5">
            <h2 className="display display-md sm:col-span-6">Where should it go?</h2>
            <div className="sm:col-span-6"><Field label="Name" name="name" autoComplete="name" value={f.name} error={errors.name} onChange={set("name")} /></div>
            <div className="sm:col-span-6"><Field label="Email" name="email" type="email" autoComplete="email" value={f.email} error={errors.email} onChange={set("email")} /></div>
            <div className="sm:col-span-6"><Field label="Street address" name="street" autoComplete="street-address" value={f.street} error={errors.street} onChange={set("street")} /></div>
            <div className="sm:col-span-3"><Field label="City" name="city" autoComplete="address-level2" value={f.city} error={errors.city} onChange={set("city")} /></div>
            <div className="sm:col-span-1"><Field label="State" name="state" autoComplete="address-level1" maxLength={2} value={f.state} error={errors.state} onChange={set("state")} /></div>
            <div className="sm:col-span-2"><Field label="ZIP code" name="zip" inputMode="numeric" autoComplete="postal-code" value={f.zip} error={errors.zip} onChange={set("zip")} /></div>
            <div className="space-y-4 sm:col-span-6">
              {bad && <Notice bad>{bad}</Notice>}
              {payable ? <p className="text-silver">You pay on Stripe&rsquo;s page. This site is in test mode, so no real card is charged.</p> : <Notice>Payment is not set up on this site yet, so orders cannot be placed. Your bag stays saved on this device.</Notice>}
              <Button main type="submit" busy={busy} disabled={!payable || short || gone.length > 0}>{payable ? `Pay ${money(sub + ship)}` : "Payment not available"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
