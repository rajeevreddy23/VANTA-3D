"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { money, productImage } from "@/data/studio";
import { useBag, useToast } from "@/lib/store";
import { Button, Heart, Lines } from "./ui";

export type Item = { id: string; name: string; category: string; line: string; price_cents: number; stock: number; image: string | null };
const own = (src: string) => src.startsWith("/api/");
export function Qty({ value, set, max = 10, name }: { value: number; set: (n: number) => void; max?: number; name: string }) {
  return <div role="group" aria-label={`Quantity of ${name}`} className="flex w-fit items-center rounded-[3px] border border-[#3a3b41]"><button type="button" aria-label="One fewer" disabled={value <= 1} onClick={() => set(value - 1)} className="size-11 text-xl disabled:opacity-35">−</button><span aria-live="polite" className="w-8 text-center">{value}</span><button type="button" aria-label="One more" disabled={value >= max} onClick={() => set(value + 1)} className="size-11 text-xl disabled:opacity-35">+</button></div>;
}
function useAdd() {
  const add = useBag((s) => s.add), say = useToast((s) => s.say);
  return (p: Item, qty: number) => { add({ id: p.id, name: p.name, price: p.price_cents }, qty); say({ text: `${p.name} is in your bag.`, href: "/bag", action: "View bag" }); };
}
export function ProductCard({ p }: { p: Item }) {
  const add = useAdd();
  return (
    <article className="group relative flex h-full flex-col">
      <Link href={`/shop/${p.id}`} aria-label={p.name} className="relative block aspect-[4/5] overflow-hidden rounded-[4px] bg-coal">
        <Image src={productImage(p)} alt="" fill unoptimized={own(productImage(p))} sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition-[transform,opacity] duration-700 group-hover:scale-105" />
        {!p.image && <Image src={`/products/${p.id}-detail.webp`} alt="" fill sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}
      </Link>
      <Heart kind="product" id={p.id} name={p.name} className="absolute right-1 top-1" />
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-3"><h2 className="text-lg font-semibold"><Link href={`/shop/${p.id}`}>{p.name}</Link></h2><p>{money(p.price_cents)}</p></div>
      <p className="mb-4 text-silver">{p.line}</p>
      <Button small className="mt-auto w-full" disabled={!p.stock} aria-label={p.stock ? `Add ${p.name} to bag` : `${p.name} is sold out`} onClick={() => add(p, 1)}>{p.stock ? "Add to bag" : "Sold out"}</Button>
    </article>
  );
}
export function ShopGrid({ items }: { items: Item[] }) {
  const [cat, setCat] = useState<string | null>(null), cats = [...new Set(items.map((i) => i.category))];
  return (
    <div className="wrap pb-24 pt-32">
      <Lines as="h1" lines={["Take the", "finish home"]} className="display display-xl" />
      <p className="mt-6 max-w-xl text-lg text-silver">Only what we use in the chair. Free US shipping from $75.</p>
      <div className="rail mt-10 gap-2" role="group" aria-label="Product type">{[null, ...cats].map((c) => <button key={c ?? "all"} type="button" className="chip" aria-pressed={c === cat} onClick={() => setCat(c)}>{c ?? "Everything"}</button>)}</div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-14 lg:grid-cols-4 lg:gap-x-6">{items.filter((i) => !cat || i.category === cat).map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {!items.length && <p className="text-silver">The shelf is empty right now.</p>}
    </div>
  );
}
export function ProductPictures({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0), [near, setNear] = useState<[number, number] | null>(null);
  return (
    <div>
      <div className="relative aspect-square cursor-zoom-in overflow-hidden rounded-[4px] bg-coal" onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = e.currentTarget.getBoundingClientRect(); setNear([((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]); }} onPointerLeave={() => setNear(null)}>
        <Image key={images[i]} src={images[i]} alt={i ? `${name}, close up` : name} fill priority unoptimized={own(images[i])} sizes="(max-width: 1024px) 100vw, 58vw" className="object-cover transition-transform duration-300" style={near ? { transform: "scale(1.7)", transformOrigin: `${near[0]}% ${near[1]}%` } : undefined} />
      </div>
      {images.length > 1 && <div className="mt-3 flex gap-3">{images.map((src, n) => <button key={src} type="button" aria-label={`Picture ${n + 1} of ${images.length}`} aria-pressed={n === i} onClick={() => setI(n)} className={`relative size-24 overflow-hidden rounded-[3px] border ${n === i ? "border-gold" : "border-iron"}`}><Image src={src} alt="" fill sizes="6rem" className="object-cover" /></button>)}</div>}
    </div>
  );
}
export function BuyBox({ p }: { p: Item }) {
  const [n, setN] = useState(1), add = useAdd();
  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-4">{p.stock > 0 && <Qty value={n} set={setN} max={Math.min(10, p.stock)} name={p.name} />}<Button main disabled={!p.stock} onClick={() => add(p, n)}>{p.stock ? "Add to bag" : "Sold out"}</Button><Heart kind="product" id={p.id} name={p.name} withText /></div>
      <p className="mt-3 text-silver">{!p.stock ? "Save it to your wishlist and check back soon." : p.stock <= 5 ? `Only ${p.stock} left.` : "In stock."}</p>
    </div>
  );
}
