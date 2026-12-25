import { z } from "zod";
import { styleBySlug } from "@/data/styles";
import { cancelBooking, closeBooking, moveBooking, type Booking } from "@/server/booking";
import { db, q } from "@/server/db";
import { Fail, day, need, post, text } from "@/server/http";

const id = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes for the ID.").max(60);
const cents = z.number().int().min(0, "Enter a price.").max(1_000_000);
const words = z.array(z.string().trim().min(1).max(80)).max(12);
const picture = z.string().max(300).regex(/^\/(looks|barbers|services|gallery|products|api\/files)\/[\w.-]+$/, "Upload a picture first.");
/** Sent when adding, so a new item can never quietly replace one that has the same ID. */
const fresh = z.boolean().default(false);
const schema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("booking"), id: z.uuid(), to: z.enum(["completed", "no-show", "cancelled"]) }),
  z.object({ op: z.literal("booking-move"), id: z.uuid(), day, start: z.number().int().min(0).max(1439) }),
  z.object({ op: z.literal("hours"), barber: id, week: z.array(z.object({ weekday: z.number().int().min(0).max(6), start: z.number().int().min(0).max(1425), end: z.number().int().min(15).max(1440) })).max(7) }),
  z.object({ op: z.literal("time-off"), barber: id, day, on: z.boolean(), reason: z.string().trim().max(80).default("") }),
  z.object({ op: z.literal("barber"), fresh, id, name: text(80, "A name"), title: text(80, "A title"), specialties: words, years: z.number().int().min(0).max(70), bio: z.string().trim().max(1000), photo: picture, portfolio: words, active: z.boolean(), login: z.email("Enter the barber's account email.").or(z.literal("")).optional() }),
  z.object({ op: z.literal("service"), fresh, id, name: text(80, "A name"), line: z.string().trim().max(120), description: z.string().trim().max(800), includes: words, minutes: z.number().int().min(15, "At least 15 minutes.").max(480), price_cents: cents, image: picture, active: z.boolean() }),
  z.object({ op: z.literal("product"), fresh, id, name: text(80, "A name"), category: text(40, "A category"), line: z.string().trim().max(120), description: z.string().trim().max(800), how: z.string().trim().max(500), size: z.string().trim().max(40), price_cents: cents, stock: z.number().int().min(0).max(100000), active: z.boolean(), image: picture.nullable().optional() }),
  z.object({ op: z.literal("offer"), fresh, code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "Codes are 3 to 20 letters and numbers."), title: text(80, "A title"), description: z.string().trim().max(300), percent: z.number().int().min(1, "Between 1 and 100.").max(100, "Between 1 and 100."), min_points: z.number().int().min(0).max(100000), active: z.boolean(), expires_on: day.nullable() }),
  z.object({ op: z.literal("review"), id: z.uuid(), to: z.enum(["approve", "hide", "delete"]) }),
  z.object({ op: z.literal("order"), id: z.uuid(), to: z.literal("sent") }),
  z.object({ op: z.literal("gallery-add"), title: text(80, "A title"), category: z.enum(["Fades", "Beards", "Classic", "Modern", "Before and after"]), image: picture, before_image: picture.nullable(), tall: z.boolean() }),
  z.object({ op: z.literal("gallery-delete"), id: z.uuid() }),
]);

export const POST = post(schema, async (d) => {
  const u = await need("admin", "barber");
  const [me] = u.role === "barber" ? await q<{ id: string }>("select id from barbers where user_id=$1", [u.id]) : [];
  // Barbers may only touch their own diary. Everything else is for the owner.
  const own = (barber: string) => { if (u.role !== "admin" && me?.id !== barber) throw new Fail("That belongs to another barber.", 403); };
  if (u.role !== "admin" && !["booking", "booking-move", "hours", "time-off"].includes(d.op)) throw new Fail("Only the owner can change this.", 403);

  if ("fresh" in d && d.fresh) {
    const [table, key, value] = d.op === "offer" ? ["offers", "code", d.code] : [`${d.op}s`, "id", d.id];
    if ((await q(`select 1 from ${table} where ${key}=$1`, [value])).length) throw new Fail(`"${value}" is already taken. Choose another, or edit the one you have.`, 409);
  }
  if (d.op === "booking" || d.op === "booking-move") {
    const [b] = await q<Booking>("select b.*, s.name service, r.name barber from bookings b join services s on s.id=b.service_id join barbers r on r.id=b.barber_id where b.id=$1", [d.id]);
    if (!b) throw new Fail("That appointment does not exist.", 404);
    own(b.barber_id);
    if (d.op === "booking-move") await moveBooking(b, d.day, d.start, true);
    else if (d.to === "cancelled") await cancelBooking(b, true);
    else await closeBooking(b.id, d.to);
  } else if (d.op === "hours") {
    own(d.barber);
    for (const w of d.week) if (w.end <= w.start) throw new Fail("Closing time must be after opening time.", 422);
    if (new Set(d.week.map((w) => w.weekday)).size !== d.week.length) throw new Fail("Each weekday can appear once.", 422);
    await (await db()).tx(async (t) => {
      await t("delete from hours where barber_id=$1", [d.barber]);
      for (const w of d.week) await t("insert into hours (barber_id,weekday,start_min,end_min) values ($1,$2,$3,$4)", [d.barber, w.weekday, w.start, w.end]);
    });
  } else if (d.op === "time-off") {
    own(d.barber);
    if (d.on) {
      const [{ n }] = await q<{ n: number }>("select count(*)::int n from bookings where barber_id=$1 and day=$2 and status='confirmed'", [d.barber, d.day]);
      if (n) throw new Fail(`There ${n === 1 ? "is 1 appointment" : `are ${n} appointments`} that day. Move or cancel first.`, 409);
      await q("insert into time_off (barber_id,day,reason) values ($1,$2,$3) on conflict do nothing", [d.barber, d.day, d.reason]);
    } else await q("delete from time_off where barber_id=$1 and day=$2", [d.barber, d.day]);
  } else if (d.op === "barber") {
    const bad = d.portfolio.find((s) => !styleBySlug(s));
    if (bad) throw new Fail(`"${bad}" is not a hairstyle on the site.`, 422);
    let login: string | null = null;
    if (d.login) {
      const [a] = await q<{ id: string }>("update users set role=case when role='customer' then 'barber' else role end where email=$1 returning id", [d.login.toLowerCase()]);
      if (!a) throw new Fail("No account uses that email. Ask the barber to sign up first.", 404);
      login = a.id;
    }
    await q(`insert into barbers (id,name,title,specialties,years,bio,photo,portfolio,active,user_id,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,99)
      on conflict (id) do update set name=$2,title=$3,specialties=$4,years=$5,bio=$6,photo=$7,portfolio=$8,active=$9,user_id=coalesce($10,barbers.user_id)`, [d.id, d.name, d.title, d.specialties, d.years, d.bio, d.photo, d.portfolio, d.active, login]);
  } else if (d.op === "service") await q(`insert into services (id,name,line,description,includes,minutes,price_cents,image,active,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,99)
      on conflict (id) do update set name=$2,line=$3,description=$4,includes=$5,minutes=$6,price_cents=$7,image=$8,active=$9`, [d.id, d.name, d.line, d.description, d.includes, d.minutes, d.price_cents, d.image, d.active]);
  else if (d.op === "product") {
    const [old] = await q("select 1 from products where id=$1", [d.id]);
    if (!old && !d.image) throw new Fail("Upload a picture for the new product first.", 422);
    await q(`insert into products (id,name,category,line,description,how,size,price_cents,stock,active,image,sort) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,99)
      on conflict (id) do update set name=$2,category=$3,line=$4,description=$5,how=$6,size=$7,price_cents=$8,stock=$9,active=$10,image=coalesce($11,products.image)`, [d.id, d.name, d.category, d.line, d.description, d.how, d.size, d.price_cents, d.stock, d.active, d.image ?? null]);
  } else if (d.op === "offer") await q("insert into offers (code,title,description,percent,min_points,active,expires_on) values ($1,$2,$3,$4,$5,$6,$7) on conflict (code) do update set title=$2,description=$3,percent=$4,min_points=$5,active=$6,expires_on=$7", [d.code, d.title, d.description, d.percent, d.min_points, d.active, d.expires_on]);
  else if (d.op === "review") await q(d.to === "delete" ? "delete from reviews where id=$1" : `update reviews set approved=${d.to === "approve"} where id=$1`, [d.id]);
  else if (d.op === "order") {
    if (!(await q("update orders set status='sent' where id=$1 and status='paid' returning id", [d.id])).length) throw new Fail("Only a paid order can be sent.", 409);
  } else if (d.op === "gallery-add") {
    if (d.category === "Before and after" && !d.before_image) throw new Fail("Add the before picture too.", 422);
    await q("insert into gallery (title,category,image,before_image,tall,kind,sort) values ($1,$2,$3,$4,$5,$6,-1)", [d.title, d.category, d.image, d.before_image, d.tall, d.category === "Before and after" ? "compare" : "photo"]);
  } else if (d.op === "gallery-delete") await q("delete from gallery where id=$1", [d.id]);
});
