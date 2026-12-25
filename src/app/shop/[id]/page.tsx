import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Lines } from "@/components/ui";
import { BuyBox, ProductCard, ProductPictures } from "@/components/ShopBits";
import { money, productImage } from "@/data/studio";
import { product, products } from "@/server/shop";
type P = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await product((await params).id); return p ? { title: p.name, description: p.description, openGraph: { images: [productImage(p)] } } : {}; }
export default async function Page({ params }: P) {
  const p = await product((await params).id);
  if (!p) notFound();
  const more = (await products()).filter((x) => x.id !== p.id).slice(0, 4);
  return (
    <div className="wrap pb-24 pt-28">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-7"><ProductPictures name={p.name} images={p.image ? [p.image] : [productImage(p), `/products/${p.id}-detail.webp`]} /></div>
        <div className="lg:col-span-5 lg:pt-10">
          <Lines as="h1" lines={[p.name]} className="display display-lg" />
          <p className="mt-3 text-lg text-silver">{p.line}</p>
          <p className="mt-6 text-2xl font-semibold">{money(p.price_cents)} <span className="text-lg font-normal text-ash">{p.size}</span></p>
          <p className="mt-6 text-lg">{p.description}</p>
          <BuyBox p={p} />
          {p.how && <div className="mt-10 border-t border-iron pt-6"><h2 className="font-semibold">How to use it</h2><p className="mt-2 text-silver">{p.how}</p></div>}
        </div>
      </div>
      {more.length > 0 && <section className="mt-24"><h2 className="display display-md mb-8">On the same shelf</h2><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{more.map((x) => <ProductCard key={x.id} p={x} />)}</div></section>}
    </div>
  );
}
