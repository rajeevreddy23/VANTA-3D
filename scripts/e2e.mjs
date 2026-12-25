// Clicks through the whole site in a real browser. Needs a running server with a fresh database:
//   rm -rf .data && ADMIN_EMAIL=owner@example.com ADMIN_PASSWORD=Test-owner-123 INSECURE_COOKIES=1 npm start
//   npm i --no-save playwright && npx playwright install chromium && npm run e2e [flow] [--phone]
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
let chromium;
for (const from of [import.meta.url, "/"]) try { ({ chromium } = createRequire(from)("playwright")); break; } catch {}
if (!chromium) { console.error("Install Playwright first: npm i --no-save playwright && npx playwright install chromium"); process.exit(1); }
const BASE = process.env.BASE ?? "http://localhost:3000", phone = process.argv.includes("--phone"), only = process.argv.slice(2).find((a) => !a.startsWith("--"));
const OUT = process.env.SHOTS ?? path.join(os.tmpdir(), "vanta-e2e"); fs.mkdirSync(OUT, { recursive: true });
const run = Date.now().toString(36), tag = phone ? "phone" : "desk";
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let failed = 0;
const must = (ok, what) => { if (!ok) throw new Error(what); console.log("   ok", what); };
async function open(opts = {}) {
  const c = await browser.newContext({ viewport: phone ? { width: 375, height: 740 } : { width: 1440, height: 900 }, hasTouch: phone, isMobile: phone, acceptDownloads: true, ...opts });
  if (!opts.intro) await c.addInitScript(() => { try { sessionStorage.setItem("vanta-intro", "1"); } catch {} });
  const p = await c.newPage(); p.setDefaultTimeout(20000); p.errs = [];
  p.on("pageerror", (e) => p.errs.push(`page error: ${e.message}`));
  p.on("console", (m) => { if (m.type() === "error" && !/status of (401|404|409|422|503)/.test(m.text())) p.errs.push(m.text()); });
  p.on("response", (r) => { if (r.status() >= 500 && r.status() !== 503) p.errs.push(`${r.status()} ${r.url()}`); });
  return p;
}
const shot = (p, n) => p.screenshot({ path: `${OUT}/${tag}-${n}.jpg`, type: "jpeg", quality: 75 });
const btn = (p, name, exact = false) => p.getByRole("button", { name, exact });
async function flat(p) { const w = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, innerWidth]); must(w[0] <= w[1] && w[2] <= (phone ? 375 : 1440), `no sideways scroll on ${new URL(p.url()).pathname}`); }
async function pickTime(p) { const t = p.getByRole("group", { name: /Morning|Afternoon|Evening/ }).getByRole("button"); await t.first().waitFor(); const n = await t.count(), b = t.nth(Math.floor(n / 2)), name = await b.textContent(); await b.click(); return name; }
async function login(p, email, password) { await p.goto(`${BASE}/login`); await p.getByLabel("Email", { exact: true }).first().fill(email); await p.getByLabel("Password", { exact: true }).fill(password); await p.locator("form").getByRole("button", { name: "Log in" }).click(); await p.waitForURL(/account|admin/); }
async function signup(p, name, email) { await p.goto(`${BASE}/login?new=1`); await p.getByLabel("Name").fill(name); await p.locator("main").getByLabel("Email").fill(email); await p.getByLabel("Password", { exact: true }).fill("Long-enough-1"); await p.locator("form").getByRole("button", { name: "Create account" }).click(); await p.waitForURL(/account/); }

const flows = {
  async guards() {
    const p = await open(); for (const u of ["/admin", "/admin?tab=customers", "/account"]) { const raw = await (await p.request.get(BASE + u)).text(); must(!/Studio admin|@example/.test(raw.replaceAll("you@example.com", "")), `signed out, ${u} sends no private data`); await p.goto(BASE + u); await p.waitForURL(/\/login/); must(!(await p.getByText("Studio admin").count()), `signed out, ${u} asks for a login`); }
    await p.goto(`${BASE}/login?next=//example.com`); must(!(await p.content()).includes('"//example.com"'), "a login link cannot send people to another site");
    for (const [u, name] of [["/api/admin", "admin"], ["/api/saved", "saved items"]]) must((await p.request.post(BASE + u, { headers: { origin: BASE }, data: { op: "gallery-delete", id: crypto.randomUUID(), kind: "style", on: true } })).status() === 401, `signed out, the ${name} API refuses`);
    for (const u of ["/barbers/nobody", "/shop/nothing", "/hairstyles/nothing", "/lab"]) must((await p.request.get(BASE + u)).status() === 404, `${u} is a 404`);
    for (const u of ["/order/VNT-NOPE", "/booking/VNT-NOPE"]) must(/We cannot/.test(await (await p.request.get(BASE + u)).text()), `${u} says it cannot be found`);
    await signup(p, "Guard Test", `guard-${tag}-${run}@example.com`); await p.goto(`${BASE}/admin?tab=customers`); await p.waitForURL(/\/account/); must(true, "customers are sent away from admin"); return p;
  },
  async intro() {
    // A plain mouse click: software 3D is too slow for Playwright to see the button as "stable" within five seconds.
    const p = await open({ intro: true }); await p.goto(BASE); await btn(p, "Skip intro").waitFor(); const at = await btn(p, "Skip intro").boundingBox(), x = at.x + at.width / 2, y = at.y + at.height / 2;
    must(await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.textContent === "Skip intro", [x, y]), "nothing covers the skip button"); must(await p.evaluate(() => document.activeElement?.textContent === "Skip intro"), "skip has the keyboard focus");
    const t = Date.now(); await p.mouse.click(x, y); await btn(p, "Skip intro").waitFor({ state: "detached" }); console.log(`   note closed ${Date.now() - t} ms after the click`); must(true, "skip closes the intro");
    await p.reload(); await btn(p, "Skip intro").waitFor({ state: "detached", timeout: 4500 }); must(true, "intro plays once per visit");
    return p;
  },
  async hero() {
    const p = await open(); await p.goto(BASE); await p.locator("canvas").first().waitFor(); await p.waitForTimeout(3500);
    const c = p.locator("canvas").first(), b = await c.boundingBox(); await shot(p, "hero-1");
    await p.mouse.move(b.x + b.width * 0.6, b.y + b.height * 0.4); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.35, b.y + b.height * 0.4, { steps: 4 }); await p.mouse.up();
    await btn(p, "Curtains").click(); await p.waitForTimeout(900); await shot(p, "hero-2-morph"); await p.waitForTimeout(2500); await shot(p, "hero-3"); must((await btn(p, "Curtains").getAttribute("aria-pressed")) === "true", "hero style switches");
    await flat(p); return p;
  },
  async explorer() {
    const p = await open(); await p.goto(`${BASE}/hairstyles`); await btn(p, "Curly", true).click(); await p.getByRole("heading", { name: "Curly taper" }).waitFor(); must(true, "collection filter works"); await p.waitForTimeout(700); await shot(p, "explorer");
    await p.getByRole("link", { name: "See it in 3D" }).click(); await p.waitForURL(/hairstyles\/./); must(await p.locator("h1").first().isVisible(), "detail page opens"); await flat(p); return p;
  },
  async studio() {
    const p = await open(); await p.goto(`${BASE}/studio?style=quiff`); await p.locator("canvas").first().waitFor(); await p.waitForTimeout(3500);
    await btn(p, "Keep to compare").click(); await p.getByText("is kept.").waitFor(); await btn(p, "Copper").click();
    await btn(p, "Classic", true).click(); await btn(p, "Slick back").click(); await p.waitForTimeout(2500); await btn(p, /Compare with Quiff/).click(); await p.waitForTimeout(2500); await shot(p, "studio-compare");
    must(await p.getByLabel(/^Compare quiff/i).count(), "comparison slider shows"); await btn(p, "Stop comparing").click();
    const [d] = await Promise.all([p.waitForEvent("download"), btn(p, "Download").click()]), size = fs.statSync(await d.path()).size; must(size > 40000, `download is a real picture (${size} bytes)`); await d.saveAs(`${OUT}/${tag}-download.png`);
    await btn(p, "Save", true).click(); await p.getByText("Saving needs an account").waitFor(); must(true, "saving asks for an account"); await flat(p); return p;
  },
  async photo() {
    const p = await open(); await p.goto(`${BASE}/studio?style=side-part`); await btn(p, "My photo").click();
    await p.locator("input[type=file]").setInputFiles({ name: "note.txt", mimeType: "text/plain", buffer: Buffer.from("no") }); await p.getByText("That is not a photo").waitFor(); must(true, "a text file is refused");
    // The licensed head stands in for a customer, so nobody's face is used without consent.
    await p.locator("input[type=file]").setInputFiles(process.env.FACE ?? "public/looks/crew-cut-front.webp"); await p.locator("main canvas").first().waitFor(); await p.waitForTimeout(3500);
    await p.getByLabel(/^Left eye marker/).press("Shift+ArrowLeft");
    // Drag the markers to where the eyes and chin are in FACE (fractions of the photo).
    if (process.env.MARKS) for (const [i, n] of ["Left eye", "Right eye", "Chin"].entries()) { const [u, v] = process.env.MARKS.split(";")[i].split(",").map(Number), stage = await p.getByAltText("Your photo").boundingBox(), m = await p.getByLabel(new RegExp(`^${n} marker`)).boundingBox(); await p.mouse.move(m.x + m.width / 2, m.y + m.height / 2); await p.mouse.down(); await p.mouse.move(stage.x + u * stage.width, stage.y + v * stage.height, { steps: 3 }); await p.mouse.up(); }
    await p.waitForTimeout(1500); await shot(p, "photo-fit"); must(await p.getByText("It is not an AI image").count(), "photo tool is labelled as 3D"); must(await p.getByText(/No AI service is connected/i).count(), "AI says it is not set up");
    await btn(p, "Compare with my photo").click(); await p.waitForTimeout(600); await shot(p, "photo-compare"); await btn(p, "Delete my photo").click(); await p.getByRole("button", { name: "Choose a photo" }).waitFor(); must(true, "photo can be deleted"); await flat(p); return p;
  },
  async guide() {
    const p = await open(); await p.goto(`${BASE}/face-guide`); await btn(p, "Round", true).click(); await btn(p, "Coily", true).click(); await p.getByText(/Round face, coily hair/i).waitFor(); must(true, "face guide answers"); await flat(p); return p;
  },
  async booking() {
    const p = await open(); await p.goto(`${BASE}/book`); await btn(p, /Skin fade/).click(); await btn(p, /Marcus/).click(); const time = await pickTime(p); await shot(p, "book-time"); await btn(p, "Continue with").click();
    await btn(p, "Check the details").click(); await p.getByText("Your name is required.").waitFor(); must(true, "empty form is refused");
    await p.getByLabel("Name").fill("Test Client"); await p.locator("main").getByLabel("Email").fill(`guest-${run}@example.com`); await p.getByLabel("Phone").fill("212 555 0100"); await btn(p, "Check the details").click(); await shot(p, "book-check");
    const twin = await open(); let clash; await Promise.all([btn(p, "Confirm booking").click(), p.waitForURL(/booking\/VNT|booking\/./)]); await p.waitForTimeout(500); await shot(p, "book-done"); must(await p.getByText(time.trim()).count(), `booked at ${time}`);
    must(await p.getByText(/email/i).count(), "page speaks plainly about email");
    // The same slot again must be refused.
    const url = new URL(p.url()); const got = await p.evaluate(async () => (await (await fetch("/api/availability?service=skin-fade&barber=marcus&page=0")).json()).days); const day = Object.keys(got).find((d) => got[d] > 0);
    clash = await twin.request.post(`${BASE}/api/bookings`, { headers: { origin: BASE }, data: { service: "skin-fade", barber: "marcus", day, start: toMin(time), name: "Second", email: "second@example.com", phone: "2125550101", notes: "" } }); must(clash.status() === 409, `same slot twice is refused (${clash.status()})`);
    await btn(p, "Change the time").click(); const t2 = await pickTime(p); await btn(p, "Move to").click(); await p.getByText("Moved to").waitFor(); must(true, `moved to ${t2}`);
    await btn(p, "Cancel booking").click(); await btn(p, "Yes, cancel it").click(); await p.getByText("Your booking is cancelled.").waitFor(); await p.waitForTimeout(600); await shot(p, "book-cancelled"); must(!(await btn(p, "Change the time").count()), "cancelled booking is closed");
    must((await p.request.get(`${BASE}${url.pathname}?key=wrong`)).status() === 404 || !(await (await p.request.get(`${BASE}${url.pathname}?key=wrong`)).text()).includes("Test Client"), "a wrong key shows nothing"); await flat(p); return p;
  },
  async account() {
    const p = await open(), email = `cust-${tag}-${run}@example.com`; await signup(p, "Casey Test", email); await shot(p, "account-empty");
    await p.goto(`${BASE}/hairstyles/quiff`); await btn(p, "Save Quiff").first().click(); await p.getByText("added to your saved styles").waitFor(); must(true, "style saved");
    await p.goto(`${BASE}/studio?style=quiff`); await p.locator("canvas").first().waitFor(); await p.waitForTimeout(3500); await btn(p, "Save", true).click(); await p.getByText("Saved to your account.").waitFor(); must(true, "preview saved");
    await p.goto(`${BASE}/book?service=skin-fade&barber=theo`); await pickTime(p); await btn(p, "Continue with").click(); await p.getByLabel("Phone").fill("2125550111"); await btn(p, "Check the details").click(); await btn(p, "Confirm booking").click(); await p.waitForURL(/booking\//);
    const o = await open(); await login(o, "owner@example.com", process.env.ADMIN_PASSWORD ?? "Test-owner-123"); await shot(o, "admin-overview");
    for (let i = 0; i < 3 && !(await o.getByText("Casey Test").count()); i++) await o.goto(`${BASE}/admin?tab=appointments${i ? `&from=${plus(14 * i)}` : ""}`); const li = o.locator("li", { hasText: "Casey Test" }).last(); await shot(o, "admin-appointments");
    await li.getByRole("button", { name: "Finished" }).click(); await o.getByText(/Marked as finished|not (happened|started)/).first().waitFor(); const closed = await o.getByText("Marked as finished").count(); console.log("   note finish:", closed ? "accepted" : "refused before the visit");
    await p.goto(`${BASE}/account`); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${tag}-account.jpg`, fullPage: true, type: "jpeg", quality: 60 });
    if (closed) { must(await p.getByText("65", { exact: true }).count(), "points arrive"); await btn(p, "Leave a review").click(); await p.getByLabel("4 out of 5").check({ force: true }); await p.getByLabel("In a sentence or two").fill("Kept the length, fixed the shape."); await btn(p, "Send review").click(); await p.getByText("Thank you.").waitFor(); must(true, "review sent");
      await o.goto(`${BASE}/admin?tab=reviews`); await o.locator("li", { hasText: "Kept the length" }).first().getByRole("button", { name: "Approve" }).click(); await o.getByText("Now on the site.").waitFor(); await p.goto(`${BASE}/barbers/theo`); must(await p.getByText("Kept the length").count(), "approved review shows"); await p.goto(`${BASE}/account`); }
    await btn(p, "Delete", true).first().click(); await btn(p, "Delete for good").click(); await p.getByText("Preview deleted.").waitFor(); must(true, "preview deleted");
    await p.getByLabel("Favourite barber").selectOption("elio"); await btn(p, "Save details").click(); await p.getByText("Your details are saved.").waitFor(); must(true, "profile saved"); await p.goto(`${BASE}/admin`); await p.waitForURL(/account/); must(true, "customers cannot open admin");
    await flat(p); await btn(p, "Log out").click(); await p.waitForURL(`${BASE}/`); await login(p, email, "Long-enough-1"); must(true, "log out and in again"); p.errs.push(...o.errs); return p;
  },
  async shop() {
    const p = await open(); await p.goto(`${BASE}/shop`); await btn(p, "Add Matte wax to bag").click(); await p.getByText("is in your bag").waitFor(); await p.goto(`${BASE}/shop/beard-oil`); await btn(p, "One more").click(); await btn(p, "Add to bag", true).first().click(); await p.getByRole("link", { name: "View bag" }).click(); await p.waitForURL(/bag/);
    await p.getByText("$80.00").or(p.getByText("$80", { exact: true })).first().waitFor(); must(await p.getByText("Free", { exact: true }).count(), "totals and free shipping add up"); must(await btn(p, "Payment not available").isDisabled(), "no key, no payment"); await shot(p, "bag");
    const r = await p.request.post(`${BASE}/api/checkout`, { headers: { origin: BASE }, data: { name: "A B", email: "a@example.com", street: "1 A St", city: "New York", state: "NY", zip: "10012", items: [{ id: "beard-oil", qty: 1 }] } }); must(!r.ok(), `checkout refuses without Stripe (${r.status()})`);
    await btn(p, "Remove Matte wax").click(); await p.waitForTimeout(300); must(!(await p.getByText("Matte wax").count()), "remove works"); await flat(p); return p;
  },
  async gallery() {
    const p = await open(); await p.goto(`${BASE}/gallery`); await btn(p, "Before and after", true).click(); await p.waitForTimeout(700); await p.locator("main").getByRole("button", { name: /^Open / }).first().click(); await p.waitForTimeout(800); await shot(p, "gallery-viewer"); await btn(p, "Next picture").click(); await p.keyboard.press("Escape"); await p.waitForTimeout(300); must(!(await p.locator("dialog[open]").count()), "viewer opens, steps and closes"); await flat(p); return p;
  },
  async admin() {
    const p = await open(); await login(p, "owner@example.com", process.env.ADMIN_PASSWORD ?? "Test-owner-123");
    for (const t of ["overview", "appointments", "availability", "barbers", "services", "products", "orders", "customers", "offers", "gallery", "reviews"]) { await p.goto(`${BASE}/admin?tab=${t}`); await shot(p, `admin-${t}`); await flat(p); }
    const png = fs.readFileSync("public/products/matte-wax.webp"), id = `test-balm-${tag}-${run}`;
    await p.goto(`${BASE}/admin?tab=products`); await btn(p, "Add a product").click(); await p.getByLabel("Name", { exact: true }).fill(`Test balm ${tag} ${run}`); await p.getByLabel("Price in dollars").fill("19.50"); await p.getByLabel("Stock").fill("3"); await p.getByLabel("Category").fill("Balm"); await btn(p, "Save", true).click(); await p.getByRole("alert").getByText("Upload a picture for the new product first.").waitFor();
    await p.locator("input[type=file]").first().setInputFiles({ name: "x.webp", mimeType: "image/webp", buffer: png }); await p.getByText("Replace picture").waitFor(); await btn(p, "Save", true).click(); await p.getByText("Saved.").waitFor(); await p.goto(`${BASE}/shop/${id}`); must(await p.getByText("Only 3 left.").count(), "new product is in the shop"); await shot(p, "admin-new-product");
    await p.goto(`${BASE}/admin?tab=services`); await btn(p, "Edit Hair wash").click(); await p.getByLabel("Price in dollars").fill("27"); await btn(p, "Save", true).click(); await p.getByText("Saved.").waitFor(); await p.goto(`${BASE}/services`); must(await p.getByText("$27").count(), "price change shows on the site"); await p.goto(`${BASE}/admin?tab=services`); await btn(p, "Edit Hair wash").click(); await p.getByLabel("Price in dollars").fill("25"); await btn(p, "Save", true).click(); await p.getByText("Saved.").waitFor();
    await p.goto(`${BASE}/admin?tab=offers`); await btn(p, "Add an offer").click(); await p.getByLabel("Code").fill(`T${run}`.toUpperCase()); await p.getByLabel("Title").fill("Test offer"); await p.getByLabel("Percent off").fill("10"); await p.getByLabel("Points it costs").fill("0"); await btn(p, "Save", true).click(); await p.getByText("Saved.").waitFor(); must(true, "offer added");
    // A barber login sees only their own diary.
    const b = await open(), mail = `barber-${tag}-${run}@example.com`; await signup(b, "Andre Okafor", mail); await p.goto(`${BASE}/admin?tab=barbers`); await btn(p, "Edit Andre Okafor").click(); await p.getByLabel("Their account email").fill(mail); await btn(p, "Save", true).click(); await p.getByText("Saved.").waitFor();
    await b.goto(`${BASE}/admin`); must((await b.getByRole("navigation", { name: "Admin" }).getByRole("link").count()) === 2, "barber sees two tabs"); await b.goto(`${BASE}/admin?tab=availability`); await b.getByLabel("Date").fill(plus(20)); await btn(b, "Add day off").click(); await b.getByText("Day off added.").waitFor(); await shot(b, "barber-availability"); await btn(b, /^Remove day off/).first().click(); await b.getByText("Day off removed.").waitFor(); must(true, "barber sets own days off");
    const no = await b.request.post(`${BASE}/api/admin`, { headers: { origin: BASE }, data: { op: "time-off", barber: "marcus", day: plus(20), on: true } }); must(no.status() === 403, "barber cannot touch another diary"); p.errs.push(...b.errs); return p;
  },
  async tour() {
    const p = await open(); await p.goto(BASE); await p.getByRole("group", { name: "Things in the studio" }).scrollIntoViewIfNeeded(); await p.waitForTimeout(2500); for (const n of ["Clippers", "Products", "Pole"]) { await btn(p, n, true).click(); await p.waitForTimeout(3500); await shot(p, `tour-${n}`); } must(await p.getByText("If it is turning, we are open.").count(), "hotspot panel opens"); return p;
  },
  async fallback() {
    const p = await open({ reducedMotion: "reduce", intro: true }); await p.goto(BASE); await p.waitForTimeout(1500); must(!(await btn(p, "Skip intro").count()), "no intro with reduced motion"); await shot(p, "reduced-hero"); await p.getByText("Walk the room").scrollIntoViewIfNeeded(); await p.waitForTimeout(700); await shot(p, "reduced-room");
    const n = await open(); await n.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; }); for (const u of ["/", "/hairstyles/quiff", "/studio"]) { await n.goto(BASE + u); await n.waitForTimeout(1200); await shot(n, `nogl${u.replace(/\W/g, "_")}`); must(!(await n.locator("canvas").count()), `no canvas without WebGL on ${u}`); } const [d] = await Promise.all([n.waitForEvent("download"), btn(n, "Download").click()]); must(!!d, "studio still downloads a picture"); p.errs.push(...n.errs); return p;
  },
  async menu() {
    const p = await open(phone ? {} : { viewport: { width: 900, height: 800 } }); await p.goto(BASE); await btn(p, "Open menu").click(); await p.waitForTimeout(300); await shot(p, "menu"); await p.locator("dialog").getByRole("link", { name: "Services" }).click(); await p.waitForURL(/services/); await p.waitForTimeout(500); must(!(await p.locator("dialog[open]").count()), "menu closes after a choice"); const box = p.getByPlaceholder("you@example.com"); await box.fill("bad"); await btn(p, "Sign up", true).click(); await p.waitForTimeout(600); await box.fill(`news-${tag}-${run}@example.com`); await btn(p, "Sign up", true).click(); await p.waitForTimeout(800); await p.getByRole("contentinfo").screenshot({ path: `${OUT}/${tag}-footer.jpg`, type: "jpeg" }); return p;
  },
};
function toMin(t) { const [, h, m, x] = /(\d+):(\d+)\s*(am|pm)/i.exec(t); return ((+h % 12) + (/pm/i.test(x) ? 12 : 0)) * 60 + +m; }
function plus(n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); }
for (const [name, fn] of Object.entries(flows)) {
  if (only && !only.split(",").includes(name)) continue;
  const t = Date.now(); console.log(`${tag} ${name}`);
  try { const p = await fn(); if (p.errs.length) throw new Error(`console: ${[...new Set(p.errs)].join(" | ").slice(0, 700)}`); } catch (e) { failed++; console.log("   FAIL", e.message.split("\n").slice(0, 6).join(" ")); for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${OUT}/${tag}-FAIL-${name}.jpg`, type: "jpeg" }).catch(() => {}); }
  for (const c of browser.contexts()) await c.close().catch(() => {});
  console.log(`   ${((Date.now() - t) / 1000).toFixed(0)}s`);
}
await browser.close();
console.log(failed ? `${failed} failed` : "all passed", OUT);
process.exit(failed ? 1 : 0);
