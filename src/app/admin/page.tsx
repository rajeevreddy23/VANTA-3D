import { TabRail } from "@/components/admin/TabRail";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Appointments, Availability, Customers, GalleryAdmin, Orders, Reviews } from "@/components/admin/Panels";
import { BarbersEditor, OffersEditor, ProductsEditor, ServicesEditor } from "@/components/admin/Editors";
import { Overview } from "@/components/admin/Overview";
import { Notice } from "@/components/ui";
import { currentUser } from "@/server/auth";
import { addDays, allBookings, studioNow } from "@/server/booking";
import { barbers, gallery, services, type Offer, type Review } from "@/server/data";
import { STUDIO } from "@/data/studio";
import { q } from "@/server/db";
import { allOrders, type Product } from "@/server/shop";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };
const TABS = [["overview", "Overview"], ["appointments", "Appointments"], ["availability", "Availability"], ["barbers", "Barbers"], ["services", "Services and prices"], ["products", "Products and stock"], ["orders", "Orders"], ["customers", "Customers"], ["offers", "Offers"], ["gallery", "Gallery"], ["reviews", "Reviews"]];
const STAFF = ["appointments", "availability"];
export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; from?: string }> }) {
  const u = await currentUser();
  if (!u) redirect("/login?next=/admin");
  if (u.role === "customer") redirect("/account");
  const p = await searchParams, admin = u.role === "admin", tabs = TABS.filter(([t]) => admin || STAFF.includes(t)), tab = tabs.find(([t]) => t === p.tab)?.[0] ?? tabs[0][0];
  const [me] = admin ? [] : await q<{ id: string }>("select id from barbers where user_id=$1", [u.id]);
  return (
    <div className="wrap pb-24 pt-28">
      <h1 className="display display-md">{admin ? "Studio admin" : "Your diary"}</h1>
      <TabRail key={tab}>{tabs.map(([t, name]) => <Link key={t} href={`/admin?tab=${t}`} aria-current={t === tab ? "page" : undefined} className={`chip inline-flex shrink-0 items-center ${t === tab ? "!border-paper !bg-paper !text-ink" : ""}`}>{name}</Link>)}</TabRail>
      <div className="mt-10">{!admin && !me ? <Notice>Your login is not linked to a barber yet. Ask the owner to add your email on the Barbers tab.</Notice> : await panel(tab, me?.id ?? null, p.from)}</div>
    </div>
  );
}
async function panel(tab: string, mine: string | null, fromRaw?: string) {
  const today = studioNow().day;
  if (tab === "overview") return <Overview {...await numbers(today)} />;
  if (tab === "appointments") {
    const from = fromRaw && /^\d{4}-\d\d-\d\d$/.test(fromRaw) && !Number.isNaN(Date.parse(fromRaw)) ? fromRaw : today;
    return <Appointments from={from} prev={addDays(from, -14)} next={addDays(from, 14)} today={today} list={(await allBookings(from, addDays(from, 13), mine)).map(({ id, ref, name, email, phone, notes, status, day, start_min, minutes, price_cents, service, barber, service_id, barber_id, style_slug }) => ({ id, ref, name, email, phone, notes, status, day, start_min, minutes, price_cents, service, barber, service_id, barber_id, style_slug }))} />;
  }
  if (tab === "availability") {
    const [team, hours, off] = await Promise.all([barbers(true), q<{ barber_id: string; weekday: number; start_min: number; end_min: number }>("select * from hours order by weekday"), q<{ barber_id: string; day: string; reason: string }>("select barber_id,day,reason from time_off where day>=$1 order by day", [today])]);
    return <Availability today={today} people={team.filter((b) => !mine || b.id === mine).map((b) => ({ id: b.id, name: b.name, hours: hours.filter((h) => h.barber_id === b.id), off: off.filter((o) => o.barber_id === b.id) }))} />;
  }
  if (tab === "barbers") return <BarbersEditor items={await q("select b.id,b.name,b.title,b.specialties,b.years,b.bio,b.photo,b.portfolio,b.active,coalesce(u.email,'') login from barbers b left join users u on u.id=b.user_id order by b.sort,b.name")} />;
  if (tab === "services") return <ServicesEditor items={await services(true)} />;
  if (tab === "products") return <ProductsEditor items={await q<Product>("select * from products order by sort,name")} />;
  if (tab === "orders") return <Orders list={(await allOrders()).map(({ id, ref, name, email, address, status, total_cents, items }) => ({ id, ref, name, email, address, status, total_cents, items }))} />;
  if (tab === "customers") return <Customers list={await q("select u.id,u.name,u.email,u.phone,u.points,(select count(*)::int from bookings b where b.user_id=u.id and b.status='completed') visits,(select coalesce(sum(price_cents),0)::int from bookings b where b.user_id=u.id and b.status='completed') spent,(select max(day) from bookings b where b.user_id=u.id and b.status='completed') last from users u where u.role='customer' order by u.created_at desc limit 500")} />;
  if (tab === "offers") return <OffersEditor items={await q<Offer>("select code,title,description,percent,min_points,active,expires_on from offers order by min_points,code")} />;
  if (tab === "gallery") return <GalleryAdmin shots={(await gallery()).map(({ id, title, category, image }) => ({ id, title, category, image }))} />;
  return <Reviews list={(await q<Review>("select v.id,v.name,v.rating,v.body,v.demo,v.approved,b.name barber from reviews v join barbers b on b.id=v.barber_id order by v.approved, v.created_at desc limit 200")).map(({ id, name, rating, body, demo, approved, barber }) => ({ id, name, rating, body, demo, approved, barber }))} />;
}
async function numbers(today: string) {
  const from = addDays(today, -29);
  const [visits, shop, top, [k]] = await Promise.all([
    q<{ day: string; n: number }>("select day, sum(price_cents)::int n from bookings where status='completed' and day between $1 and $2 group by day", [from, today]),
    q<{ day: string; n: number }>("select (created_at at time zone $1)::date as day, sum(total_cents)::int n from orders where status in ('paid','sent') and created_at > now() - interval '31 days' group by 1", [STUDIO.timezone]),
    q<{ name: string; n: number; cents: number }>("select s.name, count(*)::int n, sum(b.price_cents)::int cents from bookings b join services s on s.id=b.service_id where b.status='completed' and b.day between $1 and $2 group by s.name order by cents desc limit 6", [from, today]),
    q<{ today: number; ahead: number; ahead_cents: number; clients: number; missed: number; done: number; low: number; waiting: number }>(`select (select count(*)::int from bookings where status='confirmed' and day=$1) today, (select count(*)::int from bookings where status='confirmed' and day>=$1) ahead,
      (select coalesce(sum(price_cents),0)::int from bookings where status='confirmed' and day>=$1) ahead_cents, (select count(*)::int from users where role='customer') clients,
      (select count(*)::int from bookings where status='no-show' and day between $2 and $1) missed, (select count(*)::int from bookings where status='completed' and day between $2 and $1) done,
      (select count(*)::int from products where active and stock<=5) low, (select count(*)::int from reviews where not approved) waiting`, [today, from]),
  ]);
  const at = (l: { day: string; n: number }[], d: string) => l.find((x) => x.day === d)?.n ?? 0;
  return { days: Array.from({ length: 30 }, (_, i) => { const day = addDays(from, i); return { day, visits: at(visits, day), shop: at(shop, day) }; }), top, k };
}
