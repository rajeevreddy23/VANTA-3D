import "server-only";
import { q } from "./db";
export type Barber = { id: string; name: string; title: string; specialties: string[]; years: number; bio: string; look: string; colour: string; beard: string; photo: string | null; portfolio: string[]; active: boolean; rating: number | null; reviews: number; demo: boolean };
export type Service = { id: string; name: string; line: string; description: string; includes: string[]; minutes: number; price_cents: number; image: string; active: boolean };
export type Shot = { id: string; title: string; category: string; image: string; before_image: string | null; style_slug: string | null; tall: boolean; kind: "photo" | "compare" | "motion" };
export type Review = { id: string; barber_id: string; name: string; rating: number; body: string; demo: boolean; approved: boolean; created_at: string; barber: string };
export type Offer = { code: string; title: string; description: string; percent: number; min_points: number; active: boolean; expires_on: string | null };
const BARBER = `select b.*, r.rating, coalesce(r.n,0) reviews, coalesce(r.demo,false) demo from barbers b
  left join (select barber_id, round(avg(rating),1)::float8 rating, count(*)::int n, bool_or(demo) demo from reviews where approved group by barber_id) r on r.barber_id=b.id`;
export const barbers = (all = false) => q<Barber>(`${BARBER} where b.active or $1 order by b.sort,b.name`, [all]);
export const barber = async (id: string) => (await q<Barber>(`${BARBER} where b.id=$1 and b.active`, [id]))[0] ?? null;
export const services = (all = false) => q<Service>("select * from services where active or $1 order by sort,name", [all]);
export const gallery = () => q<Shot>("select * from gallery order by sort,created_at desc");
export const reviews = (barberId?: string) => q<Review>("select v.*, b.name barber from reviews v join barbers b on b.id=v.barber_id where v.approved and ($1::text is null or v.barber_id=$1) order by v.created_at desc limit 30", [barberId ?? null]);
export const offers = () => q<Offer>("select * from offers where active and (expires_on is null or expires_on>=current_date) order by min_points");
