import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
const api = async (p) => import(`../src/app/api/${p}/route.ts`);
const { q } = await import("../src/server/db.ts");
const call = async (fn, body, { ref, origin = "http://localhost" } = {}) => {
  const form = body instanceof FormData;
  const r = await fn(new Request("http://localhost/api", { method: "POST", headers: { origin, host: "localhost", ...(form ? {} : { "content-type": "application/json" }) }, body: form ? body : JSON.stringify(body) }), { params: Promise.resolve({ ref }) });
  return { status: r.status, ...(await r.json()) };
};
const get = async (fn, qs = "") => (await fn(new Request(`http://localhost/api?${qs}`))).json();
const auth = (await api("auth")).POST, book = (await api("bookings")).POST, change = (await api("bookings/[ref]")).POST, admin = (await api("admin")).POST, me = (await api("me")).GET, times = (await api("availability")).GET, saved = (await api("saved")).POST;
const as = async (email, password) => { globalThis.__jar.clear(); const r = await call(auth, { action: "login", email, password }); assert.equal(r.status, 200, r.error); };
const PW = "test-only-password", who = { name: "Test Person", email: "guest@example.test", phone: "212 555 0100" };
let slot;

test("seed has the full menu", async () => {
  assert.equal((await q("select 1 from services")).length, 10); assert.equal((await q("select 1 from barbers")).length, 4); assert.equal((await q("select 1 from products")).length, 8);
});
test("availability gives days and times, and Monday is closed", async () => {
  const { days } = await get(times, "service=classic-haircut&barber=marcus");
  for (const [d, n] of Object.entries(days)) if (new Date(d).getUTCDay() === 1) assert.equal(n, 0);
  const open = Object.keys(days).filter((d) => days[d] > 10).slice(-1)[0];
  const t = (await get(times, `service=classic-haircut&barber=marcus&day=${open}`)).times;
  slot = { service: "classic-haircut", barber: "marcus", day: open, start: t[4] };
  assert.ok(t.length > 10);
});
test("eight people race for one slot and one wins", async () => {
  const r = await Promise.all(Array.from({ length: 8 }, () => call(book, { ...slot, ...who })));
  assert.equal(r.filter((x) => x.status === 200).length, 1); assert.equal(r.filter((x) => x.status === 409).length, 7);
  const w = r.find((x) => x.status === 200); assert.match(w.ref, /^VNT-/); assert.equal(w.mailed, false);
  assert.equal((await call(book, { ...slot, start: slot.start + 15, ...who })).status, 409, "overlap refused");
  const moved = await call(change, { action: "move", key: w.key, day: slot.day, start: slot.start + 120 }, { ref: w.ref }); assert.equal(moved.status, 200, moved.error);
  assert.ok((await get(times, `service=classic-haircut&barber=marcus&day=${slot.day}`)).times.includes(slot.start), "old time is free again");
  assert.equal((await call(change, { action: "cancel", key: "wrong" }, { ref: w.ref })).status, 404);
  assert.equal((await call(change, { action: "cancel", key: w.key }, { ref: w.ref })).status, 200);
  assert.equal((await call(change, { action: "cancel", key: w.key }, { ref: w.ref })).status, 409);
});
test("bad input is refused in plain words", async () => {
  await q("delete from attempts");
  const r = await call(book, { ...slot, ...who, email: "nope", phone: "x" }); assert.equal(r.status, 422); assert.ok(r.fields.email && r.fields.phone);
  assert.equal((await call(book, { ...slot, ...who }, { origin: "https://evil.test" })).status, 403);
  assert.equal((await call(book, { ...slot, ...who, day: "2020-01-01" })).status, 409);
  assert.equal((await call(book, { ...slot, ...who, offer: "NOPE" })).status, 409);
});
test("accounts, saved styles and permissions", async () => {
  globalThis.__jar.clear();
  assert.equal((await call(saved, { kind: "style", id: "quiff", on: true })).status, 401);
  assert.equal((await call(auth, { action: "signup", name: "Sam", email: "sam@example.test", phone: "", password: "short" })).status, 422);
  assert.equal((await call(auth, { action: "signup", name: "Sam", email: "Sam@example.test", phone: "", password: PW })).status, 200);
  assert.equal((await call(auth, { action: "signup", name: "Sam", email: "sam@example.test", phone: "", password: PW })).status, 409);
  assert.equal((await call(auth, { action: "login", email: "sam@example.test", password: "wrong" })).status, 401);
  await call(saved, { kind: "style", id: "quiff", on: true }); await call(saved, { kind: "product", id: "matte-wax", on: true }); await call(saved, { kind: "barber", id: "theo", on: true });
  const m = await get(me); assert.deepEqual([m.saved, m.wishlist, m.user.favourite], [["quiff"], ["matte-wax"], "theo"]);
  assert.equal((await call(admin, { op: "order", id: crypto.randomUUID(), to: "sent" })).status, 403);
});
test("points are earned on a finished visit, then spent and refunded", async () => {
  const review = (await api("reviews")).POST;
  const b = await call(book, { ...slot, ...who, name: "Sam", offer: "FIRSTCUT" }); assert.equal(b.status, 200, b.error);
  const [row] = await q("select id,price_cents from bookings where ref=$1", [b.ref]); assert.equal(row.price_cents, 4675);
  assert.equal((await call(review, { booking: row.id, rating: 5, body: "Great" })).status, 409, "not finished yet");
  const samJar = new Map(globalThis.__jar);
  await as("owner@example.test", PW);
  assert.equal((await call(admin, { op: "time-off", barber: "marcus", day: slot.day, on: true })).status, 409);
  assert.equal((await call(admin, { op: "booking", id: row.id, to: "completed" })).status, 200);
  assert.equal((await call(admin, { op: "booking", id: row.id, to: "completed" })).status, 409);
  globalThis.__jar = samJar;
  assert.equal((await get(me)).user.points, 46);
  assert.equal((await call(review, { booking: row.id, rating: 5, body: "Great" })).status, 200);
  assert.equal((await call(review, { booking: row.id, rating: 5, body: "Again" })).status, 409);
  await q("update users set points=250 where email='sam@example.test'");
  const c = await call(book, { ...slot, start: slot.start + 240, ...who, offer: "LOYAL250" }); assert.equal(c.status, 200, c.error);
  assert.equal((await get(me)).user.points, 0);
  await call(change, { action: "cancel", key: c.key }, { ref: c.ref }); assert.equal((await get(me)).user.points, 250);
});
test("a barber only controls their own diary", async () => {
  await as("owner@example.test", PW);
  const b = (await q("select * from barbers where id='theo'"))[0];
  const r = await call(admin, { op: "barber", id: "theo", name: b.name, title: b.title, specialties: b.specialties, years: 9, bio: b.bio, photo: b.photo, portfolio: b.portfolio, active: true, login: "sam@example.test" }); assert.equal(r.status, 200, r.error);
  await as("sam@example.test", PW);
  const week = [{ weekday: 2, start: 600, end: 900 }];
  assert.equal((await call(admin, { op: "hours", barber: "theo", week })).status, 200); assert.equal((await call(admin, { op: "hours", barber: "elio", week })).status, 403);
  assert.equal((await call(admin, { op: "offer", code: "ABC", title: "x", description: "", percent: 100, min_points: 0, active: true, expires_on: null })).status, 403);
});
test("nothing pretends to work without its keys", async () => {
  const c = await api("checkout"), ai = await api("ai-preview");
  assert.equal((await c.GET().then((r) => r.json())).available, false);
  const r = await call(c.POST, { items: [{ id: "matte-wax", qty: 1 }], name: "A", email: who.email, street: "1 A St", city: "NY", state: "NY", zip: "10012" }); assert.equal(r.status, 503); assert.match(r.error, /nothing was charged/);
  assert.equal((await q("select 1 from orders")).length, 0); assert.equal((await q("select stock from products where id='matte-wax'"))[0].stock, 48);
  const f = new FormData(); f.set("consent", "yes"); assert.equal((await call(ai.POST, f)).status, 503);
});
test("previews are private and really deleted; junk files are refused", async () => {
  const p = await api("previews"), file = (await api("files/[id]")).GET;
  const form = (blob) => { const f = new FormData(); f.set("image", blob, "a.webp"); f.set("slug", "quiff"); f.set("colour", "black"); f.set("beard", "short"); f.set("length", "1"); return f; };
  assert.equal((await call(p.POST, form(new Blob(["not an image"])))).status, 400);
  assert.equal((await call(p.POST, form(new Blob([await sharp({ create: { width: 40, height: 40, channels: 3, background: "#888" } }).png().toBuffer()])))).status, 200);
  const [x] = await q("select id,file_id from previews"), open = () => file(new Request("http://localhost"), { params: Promise.resolve({ id: x.file_id }) });
  assert.equal((await open()).status, 200);
  const jar = globalThis.__jar; globalThis.__jar = new Map(); assert.equal((await open()).status, 404); globalThis.__jar = jar;
  assert.equal((await call(p.DELETE, { id: x.id })).status, 200); assert.equal((await q("select 1 from files")).length, 0);
});
test("the owner can add a product, and a new one never replaces an old one", async () => {
  await as("owner@example.test", PW);
  const item = { op: "product", fresh: true, id: "test-balm", name: "Test balm", category: "Balm", line: "", description: "", how: "", size: "50 g", price_cents: 1950, stock: 3, active: true, image: null };
  const none = await call(admin, item); assert.equal(none.status, 422); assert.match(none.error, /Upload a picture/);
  assert.equal((await call(admin, { ...item, image: "https://evil.test/x.png" })).status, 422);
  assert.equal((await call(admin, { ...item, image: "/products/matte-wax.webp", price_cents: -1 })).status, 422);
  assert.equal((await q("select 1 from products where id='test-balm'")).length, 0);
  const png = await sharp({ create: { width: 60, height: 60, channels: 3, background: "#777" } }).png().toBuffer(), f = new FormData(); f.set("image", new Blob([png]), "a.png");
  const up = await call((await api("admin/upload")).POST, f); assert.equal(up.status, 200, up.error); assert.match(up.url, /^\/api\/files\//);
  const added = await call(admin, { ...item, image: up.url }); assert.equal(added.status, 200, added.error);
  const [row] = await q("select name,price_cents,stock,active,image from products where id='test-balm'"); assert.deepEqual(row, { name: "Test balm", price_cents: 1950, stock: 3, active: true, image: up.url });
  const clash = await call(admin, { ...item, id: "matte-wax", image: up.url }); assert.equal(clash.status, 409);
  assert.equal((await q("select name from products where id='matte-wax'"))[0].name, "Matte wax");
  assert.equal((await call(admin, { ...item, fresh: false, price_cents: 2100 })).status, 200);
  const [now] = await q("select price_cents,image from products where id='test-balm'"); assert.deepEqual(now, { price_cents: 2100, image: up.url }, "an edit keeps the picture");
  await as("sam@example.test", PW); assert.equal((await call(admin, item)).status, 403); assert.equal((await call((await api("admin/upload")).POST, f)).status, 403);
  globalThis.__jar.clear(); assert.equal((await call(admin, item)).status, 401);
});
