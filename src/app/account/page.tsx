import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, PreviewTile, ProfileForm, ReviewForm } from "@/components/AccountBits";
import { StyleCard } from "@/components/StyleBits";
import { Heart, Lines } from "@/components/ui";
import { COLOURS, styleBySlug } from "@/data/styles";
import { clock, longDate, money, productImage, shortDate } from "@/data/studio";
import { currentUser } from "@/server/auth";
import { bookingsOf } from "@/server/booking";
import { barbers, offers } from "@/server/data";
import { q } from "@/server/db";
import { ordersOf, type Product } from "@/server/shop";
export const metadata: Metadata = { title: "Your account", robots: { index: false } };
export default async function Page() {
  const u = await currentUser();
  if (!u) redirect("/login?next=/account");
  const [books, team, deals, saved, wish, pics, orders] = await Promise.all([
    bookingsOf(u.id), barbers(), offers(), q<{ slug: string }>("select slug from saved_styles where user_id=$1 order by created_at desc", [u.id]),
    q<Product>("select p.* from wishlist w join products p on p.id=w.product_id where w.user_id=$1 and p.active order by p.sort", [u.id]),
    q<{ id: string; slug: string; colour: string; file_id: string | null }>("select id,slug,colour,file_id from previews where user_id=$1 order by created_at desc", [u.id]), ordersOf(u.id),
  ]);
  const next = books.filter((b) => b.status === "confirmed").reverse(), past = books.filter((b) => b.status !== "confirmed"), looks = saved.flatMap((s) => styleBySlug(s.slug) ?? []);
  const goal = deals.filter((d) => d.min_points > u.points).sort((a, b) => a.min_points - b.min_points)[0];
  return (
    <div className="wrap pb-24 pt-32">
      <div className="flex flex-wrap items-end justify-between gap-6"><Lines as="h1" lines={[`Hello, ${u.name.split(" ")[0]}`]} className="display display-lg" /><div className="flex gap-3">{u.role !== "customer" && <Link className="btn btn-line btn-sm" href="/admin">Admin</Link>}<LogOut /></div></div>
      <div className="mt-14 grid grid-cols-1 gap-14 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h2 className="display display-md">Coming up</h2>
          {next.length ? <ul className="mt-6 space-y-3">{next.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] bg-coal p-5"><div><p className="text-xl font-semibold">{longDate(b.day)} at {clock(b.start_min)}</p><p className="text-silver">{b.service} with {b.barber}. {b.ref}</p></div><Link className="btn btn-line btn-sm" href={`/booking/${b.ref}?key=${b.manage_token}`}>View or change</Link></li>)}</ul>
            : <div className="mt-6"><p className="text-silver">Nothing booked.</p><Link className="btn metal btn-main mt-5" href={u.favourite_barber ? `/book?barber=${u.favourite_barber}` : "/book"}>Book a chair</Link></div>}
          {past.length > 0 && <><h2 className="display display-md mt-14">Past visits</h2><ul className="mt-6 border-t border-iron">{past.map((b) => <li key={b.id} className="border-b border-iron py-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold">{b.service} with {b.barber}</p><p className="text-silver">{shortDate(b.day)}, {b.status === "no-show" ? "missed" : b.status}</p></div><Link className="link-quiet inline-flex min-h-11 items-center" href={`/book?service=${b.service_id}&barber=${b.barber_id}`}>Book again</Link></div>{b.status === "completed" && !b.reviewed && <ReviewForm booking={b.id} barber={b.barber} />}</li>)}</ul></>}
        </section>
        <section className="lg:col-span-4 lg:col-start-9">
          <h2 className="display display-md">Points</h2>
          <p className="display mt-5 text-7xl text-gold">{u.points}</p>
          <p className="mt-3 text-silver">One point for every dollar, added after each finished visit.{goal ? ` ${goal.min_points - u.points} more unlocks "${goal.title}".` : ""}</p>
          <h3 className="mt-10 text-lg font-semibold">Offers</h3>
          <ul className="mt-3 border-t border-iron">{deals.map((d) => { const ok = u.points >= d.min_points; return <li key={d.code} className={`border-b border-iron py-4 ${ok ? "" : "text-ash"}`}><p className="flex items-baseline justify-between gap-3"><span className="font-semibold">{d.title}</span><span>{d.percent}% off</span></p><p className="text-[0.98rem]">{d.description}</p>{ok ? <Link className="link mt-2 inline-block text-gold" href={`/book?offer=${d.code}`}>Use {d.code}</Link> : <p className="mt-1">Needs {d.min_points} points</p>}</li>; })}{!deals.length && <li className="py-4 text-silver">No offers right now.</li>}</ul>
        </section>
      </div>
      <section className="mt-20"><h2 className="display display-md">Saved cuts</h2>{looks.length ? <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 lg:grid-cols-6">{looks.map((s) => <div key={s.slug} className="relative"><StyleCard s={s} /><Heart kind="style" id={s.slug} name={s.name} className="absolute right-1 top-1" /></div>)}</div> : <p className="mt-4 text-silver">Tap the heart on any cut to keep it here. <Link className="link text-paper" href="/hairstyles">Browse the cuts</Link></p>}</section>
      <section className="mt-20"><h2 className="display display-md">Saved previews</h2>{pics.length ? <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{pics.map((p) => <PreviewTile key={p.id} id={p.id} file={p.file_id} slug={p.slug} name={styleBySlug(p.slug)?.name ?? "Look"} colour={p.colour} colourName={COLOURS.find((c) => c.id === p.colour)?.name ?? ""} />)}</div> : <p className="mt-4 text-silver">Looks you save in the studio show up here. Only you can see them. <Link className="link text-paper" href="/studio">Open the studio</Link></p>}</section>
      {wish.length > 0 && <section className="mt-20"><h2 className="display display-md">Wishlist</h2><div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">{wish.map((p) => <div key={p.id} className="relative"><Link href={`/shop/${p.id}`}><span className="relative block aspect-square overflow-hidden rounded-[4px] bg-coal"><Image src={productImage(p)} alt="" fill sizes="(max-width: 768px) 50vw, 16vw" className="object-cover" /></span><span className="mt-3 block font-semibold">{p.name}</span><span className="text-silver">{money(p.price_cents)}</span></Link><Heart kind="product" id={p.id} name={p.name} className="absolute right-1 top-1" /></div>)}</div></section>}
      {orders.length > 0 && <section className="mt-20"><h2 className="display display-md">Orders</h2><ul className="mt-6 border-t border-iron">{orders.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-iron py-4"><div><p className="font-semibold">{o.ref}, {money(o.total_cents)}</p><p className="text-silver">{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}. {o.status[0].toUpperCase() + o.status.slice(1)}.</p></div><Link className="link-quiet inline-flex min-h-11 items-center" href={`/order/${o.ref}?key=${o.view_token}`}>View order</Link></li>)}</ul></section>}
      <section className="mt-20 max-w-2xl"><h2 className="display display-md mb-6">Your details</h2><ProfileForm name={u.name} phone={u.phone} email={u.email} favourite={u.favourite_barber} barbers={team.map((b) => ({ id: b.id, name: b.name }))} /></section>
    </div>
  );
}
