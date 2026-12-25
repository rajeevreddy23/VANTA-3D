import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { STUDIO, clock, longDate } from "@/data/studio";
import { db, isUnique, q, type Q } from "./db";
import { sendMail } from "./mail";

export const STEP = 15;
const BOOK_AHEAD = 60;
export function studioNow() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO.timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { day: `${parts.year}-${parts.month}-${parts.day}`, min: +parts.hour * 60 + +parts.minute };
}
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const valid = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day);
const slotsOf = (start: number, minutes: number) => Array.from({ length: Math.ceil(minutes / STEP) }, (_, i) => start + i * STEP);

/** Free start times for each barber on a day. */
export async function openTimes(day: string, minutes: number, barber?: string, run: Q = q, ignore?: string): Promise<Record<string, number[]>> {
  const now = studioNow();
  if (!valid(day) || day < now.day || daysBetween(now.day, day) > BOOK_AHEAD) return {};
  const shifts = await run<{ barber_id: string; start_min: number; end_min: number }>(
    `select h.barber_id,h.start_min,h.end_min from hours h join barbers b on b.id=h.barber_id and b.active
     where h.weekday=$1 and ($2::text is null or h.barber_id=$2) and not exists (select 1 from time_off t where t.barber_id=h.barber_id and t.day=$3)`, [weekday(day), barber ?? null, day]);
  const taken = await run<{ barber_id: string; slot: number }>("select barber_id,slot from booking_slots where day=$1 and ($2::uuid is null or booking_id<>$2)", [day, ignore ?? null]);
  const busy = new Set(taken.map((t) => `${t.barber_id}:${t.slot}`));
  const out: Record<string, number[]> = {};
  for (const s of shifts) {
    const list: number[] = [];
    for (let m = s.start_min; m + minutes <= s.end_min; m += STEP) {
      if (day === now.day && m < now.min + 30) continue;
      if (slotsOf(m, minutes).every((x) => !busy.has(`${s.barber_id}:${x}`))) list.push(m);
    }
    out[s.barber_id] = list;
  }
  return out;
}
/** Which days in a range have at least one opening. */
export async function openDays(from: string, count: number, minutes: number, barber?: string) {
  const out: Record<string, number> = {};
  for (let i = 0; i < count; i++) {
    const day = addDays(from, i);
    out[day] = Object.values(await openTimes(day, minutes, barber)).reduce((n, l) => n + l.length, 0);
  }
  return out;
}

export class BookingError extends Error {}
const TAKEN = "Someone just took that time. Pick another one.";
export type Booking = { id: string; ref: string; manage_token: string; user_id: string | null; barber_id: string; service_id: string; day: string; start_min: number; minutes: number; name: string; email: string; phone: string; notes: string; style_slug: string | null; status: string; price_cents: number; offer_code: string | null; service: string; barber: string };
const VIEW = "select b.*, s.name service, r.name barber from bookings b join services s on s.id=b.service_id join barbers r on r.id=b.barber_id";
const makeRef = () => "VNT-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");

export async function offerFor(code: string | undefined, userId: string | null, run: Q = q) {
  if (!code) return null;
  const [o] = await run<{ code: string; title: string; percent: number; min_points: number }>("select code,title,percent,min_points from offers where code=$1 and active and (expires_on is null or expires_on>=$2)", [code.trim().toUpperCase(), studioNow().day]);
  if (!o) throw new BookingError("That code is not valid.");
  if (o.min_points > 0) {
    const [u] = userId ? await run<{ points: number }>("select points from users where id=$1", [userId]) : [];
    if (!u || u.points < o.min_points) throw new BookingError(`That offer needs ${o.min_points} points. Log in to use yours.`);
  }
  return o;
}

export async function createBooking(input: { service: string; barber: string; day: string; start: number; name: string; email: string; phone: string; notes: string; style?: string; offer?: string }, userId: string | null) {
  const d = await db();
  try {
    const id = await d.tx(async (t) => {
      const [service] = await t<{ minutes: number; price_cents: number }>("select minutes,price_cents from services where id=$1 and active", [input.service]);
      if (!service) throw new BookingError("That service is no longer offered.");
      const times = await openTimes(input.day, service.minutes, input.barber === "any" ? undefined : input.barber, t);
      const barber = Object.keys(times).find((b) => times[b].includes(input.start));
      if (!barber) throw new BookingError(TAKEN);
      const offer = await offerFor(input.offer, userId, t);
      if (offer?.min_points) {
        const used = await t("update users set points=points-$1 where id=$2 and points>=$1 returning id", [offer.min_points, userId]);
        if (!used.length) throw new BookingError("You do not have enough points for that offer.");
      }
      const price = Math.round(service.price_cents * (1 - (offer?.percent ?? 0) / 100));
      const [b] = await t<{ id: string }>(
        `insert into bookings (ref,manage_token,user_id,barber_id,service_id,day,start_min,minutes,name,email,phone,notes,style_slug,price_cents,offer_code)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) returning id`,
        [makeRef(), randomBytes(18).toString("base64url"), userId, barber, input.service, input.day, input.start, service.minutes, input.name, input.email.toLowerCase(), input.phone, input.notes, input.style ?? null, price, offer?.code ?? null]);
      for (const s of slotsOf(input.start, service.minutes)) await t("insert into booking_slots (barber_id,day,slot,booking_id) values ($1,$2,$3,$4)", [barber, input.day, s, b.id]);
      return b.id;
    });
    const [b] = await q<Booking>(`${VIEW} where b.id=$1`, [id]);
    const mailed = await notify(b, "is confirmed");
    return { booking: b, mailed };
  } catch (e) {
    if (isUnique(e)) throw new BookingError(TAKEN);
    throw e;
  }
}
export const findBooking = async (ref: string, token: string) => (await q<Booking>(`${VIEW} where b.ref=$1 and b.manage_token=$2`, [ref.toUpperCase(), token]))[0] ?? null;
export const bookingsOf = (userId: string) => q<Booking & { reviewed: boolean }>(`select x.*, exists(select 1 from reviews v where v.booking_id=x.id) reviewed from (${VIEW}) x where x.user_id=$1 order by x.day desc, x.start_min desc`, [userId]);
export const allBookings = (from: string, to: string, barber: string | null) => q<Booking>(`${VIEW} where b.day between $1 and $2 and ($3::text is null or b.barber_id=$3) order by b.day, b.start_min`, [from, to, barber]);

function changeable(b: Booking) {
  if (b.status !== "confirmed") return false;
  const now = studioNow();
  return daysBetween(now.day, b.day) * 1440 + b.start_min - now.min >= STUDIO.cancelHours * 60;
}
export const canChange = changeable;
const LATE = `Changes close ${STUDIO.cancelHours} hours before the appointment. Call ${STUDIO.phone}.`;

export async function cancelBooking(b: Booking, staff = false) {
  if (b.status !== "confirmed") throw new BookingError("This appointment is not active.");
  if (!staff && !changeable(b)) throw new BookingError(LATE);
  await (await db()).tx(async (t) => {
    const done = await t<{ offer_code: string | null; user_id: string | null }>("update bookings set status='cancelled' where id=$1 and status='confirmed' returning offer_code,user_id", [b.id]);
    await t("delete from booking_slots where booking_id=$1", [b.id]);
    if (done[0]?.offer_code && done[0].user_id) await t("update users set points=points+coalesce((select min_points from offers where code=$1),0) where id=$2", [done[0].offer_code, done[0].user_id]);
  });
  await notify({ ...b, status: "cancelled" }, "is cancelled");
}
export async function moveBooking(b: Booking, day: string, start: number, staff = false) {
  if (b.status !== "confirmed") throw new BookingError("This appointment is not active.");
  if (!staff && !changeable(b)) throw new BookingError(LATE);
  try {
    await (await db()).tx(async (t) => {
      const times = await openTimes(day, b.minutes, b.barber_id, t, b.id);
      if (!times[b.barber_id]?.includes(start)) throw new BookingError(TAKEN);
      await t("delete from booking_slots where booking_id=$1", [b.id]);
      for (const s of slotsOf(start, b.minutes)) await t("insert into booking_slots (barber_id,day,slot,booking_id) values ($1,$2,$3,$4)", [b.barber_id, day, s, b.id]);
      await t("update bookings set day=$1,start_min=$2 where id=$3", [day, start, b.id]);
    });
  } catch (e) {
    if (isUnique(e)) throw new BookingError(TAKEN);
    throw e;
  }
  await notify({ ...b, day, start_min: start }, "has moved");
}
/** Staff closes an appointment. Points are only earned when it happened. */
export async function closeBooking(id: string, status: "completed" | "no-show") {
  await (await db()).tx(async (t) => {
    const [b] = await t<{ user_id: string | null; price_cents: number }>("update bookings set status=$1 where id=$2 and status='confirmed' returning user_id,price_cents", [status, id]);
    if (!b) throw new BookingError("This appointment is already closed.");
    if (status === "completed" && b.user_id) await t("update users set points=points+$1 where id=$2", [Math.floor(b.price_cents / 100) * STUDIO.pointsPerDollar, b.user_id]);
  });
}
const notify = (b: Booking, what: string) =>
  sendMail(b.email, `Your appointment ${b.ref} ${what}`, `${b.name}, your appointment ${what}.\n\n${b.service} with ${b.barber}\n${longDate(b.day)} at ${clock(b.start_min)}\n${STUDIO.street}, ${STUDIO.city}\nReference ${b.ref}\n\nView or change it: ${process.env.SITE_URL ?? "http://localhost:3000"}/booking/${b.ref}?key=${b.manage_token}`);
