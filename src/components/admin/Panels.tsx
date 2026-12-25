"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { styleBySlug } from "@/data/styles";
import { clock, longDate, money, shortDate } from "@/data/studio";
import { TimePicker, type When } from "../TimePicker";
import { Button, Field, Notice, Stars } from "../ui";
import { Picture } from "./Editors";
import { useAct } from "./use";

type Appt = { id: string; ref: string; name: string; email: string; phone: string; notes: string; status: string; day: string; start_min: number; minutes: number; price_cents: number; service: string; barber: string; service_id: string; barber_id: string; style_slug: string | null };
export function Appointments({ list, from, prev, next, today }: { list: Appt[]; from: string; prev: string; next: string; today: string }) {
  const days = [...new Set(list.map((b) => b.day))], router = useRouter(), go = (d: string) => `/admin?tab=appointments&from=${d}`;
  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center gap-3"><Link className="chip inline-flex items-center" href={go(prev)}>Earlier</Link>{from !== today && <Link className="chip inline-flex items-center" href={go(today)}>Today</Link>}<Link className="chip inline-flex items-center" href={go(next)}>Later</Link><label className="flex items-center gap-3 text-silver">From<input type="date" className="field !w-auto" value={from} onChange={(e) => e.target.value && router.push(go(e.target.value))} /></label></div>
      {!days.length && <p className="mt-10 text-silver">No appointments in these two weeks.</p>}
      {days.map((d) => <section key={d} className="mt-10"><h2 className="text-xl font-semibold">{d === today ? "Today, " : ""}{longDate(d)}</h2><ul className="mt-3 border-t border-iron">{list.filter((b) => b.day === d).map((b) => <Visit key={b.id} b={b} />)}</ul></section>)}
    </div>
  );
}
function Visit({ b }: { b: Appt }) {
  const { act, busy } = useAct(), [mode, setMode] = useState<"" | "move" | "cancel">(""), [when, setWhen] = useState<When | null>(null), live = b.status === "confirmed";
  return (
    <li className="border-b border-iron py-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[7rem_1fr_auto] md:items-start">
        <p className="text-lg font-semibold">{clock(b.start_min)}</p>
        <div className="min-w-0"><p className="font-semibold">{b.name}, {b.service}{!live && <span className="font-normal text-ash"> ({b.status})</span>}</p><p className="text-silver">{b.barber}, {b.minutes} min, {money(b.price_cents)}. {b.ref}</p><p className="break-words text-silver"><a className="link-quiet" href={`tel:${b.phone}`}>{b.phone}</a>, <a className="link-quiet" href={`mailto:${b.email}`}>{b.email}</a></p>{b.style_slug && styleBySlug(b.style_slug) && <p className="text-silver">Wants the <Link className="link" href={`/hairstyles/${b.style_slug}`}>{styleBySlug(b.style_slug)!.name.toLowerCase()}</Link></p>}{b.notes && <p className="mt-1 border-l border-gold pl-3">{b.notes}</p>}</div>
        {live && <div className="flex flex-wrap gap-2"><Button small busy={busy} onClick={() => act({ op: "booking", id: b.id, to: "completed" }, "Marked as finished. Points are added.")}>Finished</Button><Button small disabled={busy} onClick={() => act({ op: "booking", id: b.id, to: "no-show" }, "Marked as missed.")}>Missed</Button><Button small disabled={busy} onClick={() => setMode(mode === "move" ? "" : "move")}>Move</Button><Button small disabled={busy} onClick={() => setMode("cancel")}>Cancel</Button></div>}
      </div>
      {live && mode === "cancel" && <div className="mt-4 flex flex-wrap items-center gap-3 bg-coal p-4"><p className="mr-auto">Cancel {b.name}&rsquo;s appointment?</p><Button small busy={busy} onClick={() => act({ op: "booking", id: b.id, to: "cancelled" }, "Appointment cancelled.")}>Yes, cancel it</Button><Button small onClick={() => setMode("")}>Keep it</Button></div>}
      {live && mode === "move" && <div className="mt-4 bg-coal p-5"><TimePicker service={b.service_id} barber={b.barber_id} value={when} onPick={setWhen} /><Button small main className="mt-5" busy={busy} disabled={!when} onClick={async () => { if (when && await act({ op: "booking-move", id: b.id, ...when }, "Appointment moved.")) setMode(""); }}>{when ? `Move to ${longDate(when.day)}, ${clock(when.start)}` : "Pick a time"}</Button></div>}
    </li>
  );
}
type Person = { id: string; name: string; hours: { weekday: number; start_min: number; end_min: number }[]; off: { day: string; reason: string }[] };
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, mins = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };
export function Availability({ people, today }: { people: Person[]; today: string }) {
  const [id, setId] = useState(people[0]?.id), p = people.find((x) => x.id === id);
  if (!p) return <p className="text-silver">No barbers yet.</p>;
  return <div className="max-w-4xl">{people.length > 1 && <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Barber">{people.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={x.id === id} onClick={() => setId(x.id)}>{x.name}</button>)}</div>}<Week key={p.id} p={p} today={today} /></div>;
}
function Week({ p, today }: { p: Person; today: string }) {
  const [w, setW] = useState(() => DAYS.map((_, i) => { const h = p.hours.find((x) => x.weekday === i); return { on: !!h, start: hhmm(h?.start_min ?? 600), end: hhmm(h?.end_min ?? 1200) }; })), [day, setDay] = useState(""), [reason, setReason] = useState(""), hours = useAct(), off = useAct();
  const edit = (i: number, x: Partial<(typeof w)[number]>) => setW((o) => o.map((d, n) => (n === i ? { ...d, ...x } : d)));
  return (
    <div className="grid grid-cols-1 gap-14 lg:grid-cols-2">
      <form noValidate onSubmit={(e) => { e.preventDefault(); void hours.act({ op: "hours", barber: p.id, week: w.flatMap((d, i) => (d.on ? [{ weekday: i, start: mins(d.start), end: mins(d.end) }] : [])) }, "Hours saved."); }}>
        <h2 className="text-xl font-semibold">Weekly hours</h2><p className="mt-1 text-silver">Appointments already in the diary stay where they are.</p>
        <ul className="mt-4 border-t border-iron">{w.map((d, i) => <li key={DAYS[i]} className="flex min-h-16 flex-wrap items-center gap-3 border-b border-iron py-2"><label className="flex min-h-11 w-32 items-center gap-3"><input type="checkbox" className="size-5 accent-[#d3b27c]" checked={d.on} onChange={(e) => edit(i, { on: e.target.checked })} />{DAYS[i]}</label>{d.on ? <><input type="time" step={900} className="field !w-32" aria-label={`${DAYS[i]} opens`} value={d.start} onChange={(e) => edit(i, { start: e.target.value })} /><input type="time" step={900} className="field !w-32" aria-label={`${DAYS[i]} closes`} value={d.end} onChange={(e) => edit(i, { end: e.target.value })} /></> : <span className="text-ash">Off</span>}</li>)}</ul>
        {hours.bad && <div className="mt-4"><Notice bad>{hours.bad}</Notice></div>}<Button small main type="submit" className="mt-5" busy={hours.busy}>Save hours</Button>
      </form>
      <div><h2 className="text-xl font-semibold">Days off</h2>
        <form noValidate className="mt-4 space-y-4" onSubmit={async (e) => { e.preventDefault(); if (await off.act({ op: "time-off", barber: p.id, day, on: true, reason }, "Day off added.")) { setDay(""); setReason(""); } }}><Field label="Date" type="date" name="day" min={today} value={day} error={off.fields.day} onChange={(e) => setDay(e.target.value)} /><Field label="Reason (optional, staff only)" name="reason" value={reason} onChange={(e) => setReason(e.target.value)} />{off.bad && !off.fields.day && <Notice bad>{off.bad}</Notice>}<Button small type="submit" busy={off.busy}>Add day off</Button></form>
        <ul className="mt-6 border-t border-iron">{p.off.map((o) => <li key={o.day} className="flex items-center justify-between gap-3 border-b border-iron py-3"><span>{longDate(o.day)}{o.reason && <span className="text-silver">, {o.reason}</span>}</span><Button small aria-label={`Remove day off ${longDate(o.day)}`} onClick={() => off.act({ op: "time-off", barber: p.id, day: o.day, on: false }, "Day off removed.")}>Remove</Button></li>)}{!p.off.length && <li className="py-3 text-silver">None planned.</li>}</ul></div>
    </div>
  );
}
type Client = { id: string; name: string; email: string; phone: string; points: number; visits: number; spent: number; last: string | null };
export function Customers({ list }: { list: object[] }) {
  const [find, setFind] = useState(""), t = find.trim().toLowerCase(), rows = (list as Client[]).filter((c) => !t || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(t));
  return <div><div className="max-w-md"><Field label="Find by name, email or phone" type="search" value={find} onChange={(e) => setFind(e.target.value)} /></div>
    <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[46rem] text-left"><thead className="text-ash"><tr>{["Name", "Contact", "Visits", "Spent", "Points", "Last visit"].map((h) => <th key={h} className="py-2 pr-4 font-normal">{h}</th>)}</tr></thead><tbody>{rows.map((c) => <tr key={c.id} className="border-t border-iron align-top"><td className="py-3 pr-4 font-semibold">{c.name}</td><td className="pr-4 pt-3 text-silver">{c.email}{c.phone && <><br />{c.phone}</>}</td><td className="pt-3">{c.visits}</td><td className="pt-3">{money(c.spent)}</td><td className="pt-3">{c.points}</td><td className="pt-3">{c.last ? shortDate(c.last) : "None"}</td></tr>)}</tbody></table></div>{!rows.length && <p className="py-4 text-silver">{t ? "Nobody matches that." : "No customer accounts yet."}</p>}</div>;
}
type Ord = { id: string; ref: string; name: string; email: string; address: Record<string, string>; status: string; total_cents: number; items: { name: string; qty: number }[] };
export function Orders({ list }: { list: Ord[] }) {
  const { act, busy } = useAct();
  if (!list.length) return <p className="text-silver">No orders yet.</p>;
  return <ul className="max-w-4xl border-t border-iron">{list.map((o) => <li key={o.id} className="flex flex-wrap items-start justify-between gap-4 border-b border-iron py-4"><div><p className="font-semibold">{o.ref}, {money(o.total_cents)} <span className="font-normal text-ash">({o.status})</span></p><p>{o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}</p><p className="text-silver">{o.name}, {o.address.street}, {o.address.city}, {o.address.state} {o.address.zip}. {o.email}</p></div>{o.status === "paid" && <Button small busy={busy} onClick={() => act({ op: "order", id: o.id, to: "sent" }, "Marked as sent.")}>Mark as sent</Button>}</li>)}</ul>;
}
type Rev = { id: string; name: string; rating: number; body: string; demo: boolean; approved: boolean; barber: string };
export function Reviews({ list }: { list: Rev[] }) {
  const { act, busy } = useAct(), [ask, setAsk] = useState<string | null>(null);
  if (!list.length) return <p className="text-silver">No reviews yet.</p>;
  return <ul className="max-w-4xl border-t border-iron">{list.map((r) => <li key={r.id} className="flex flex-wrap items-start justify-between gap-4 border-b border-iron py-5"><div className="max-w-xl"><p className="text-silver"><Stars value={r.rating} /> {r.name}, on {r.barber}{r.demo && ", sample"}</p><p className="mt-1 text-lg">{r.body}</p><p className="mt-1 text-ash">{r.approved ? "On the site" : "Waiting for you"}</p></div><div className="flex gap-2"><Button small disabled={busy} onClick={() => act({ op: "review", id: r.id, to: r.approved ? "hide" : "approve" }, r.approved ? "Taken off the site." : "Now on the site.")}>{r.approved ? "Hide" : "Approve"}</Button>{ask === r.id ? <Button small disabled={busy} onClick={() => act({ op: "review", id: r.id, to: "delete" }, "Review deleted.")}>Delete for good</Button> : <Button small onClick={() => setAsk(r.id)}>Delete</Button>}</div></li>)}</ul>;
}
export function GalleryAdmin({ shots }: { shots: { id: string; title: string; category: string; image: string }[] }) {
  const blank = { title: "", category: "Fades", image: "", before_image: "", tall: true }, [f, setF] = useState(blank), { act, busy, fields, bad } = useAct(), [ask, setAsk] = useState<string | null>(null), pair = f.category === "Before and after";
  return (
    <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
      <form noValidate className="space-y-5 lg:col-span-4" onSubmit={async (e) => { e.preventDefault(); if (await act({ op: "gallery-add", ...f, before_image: pair ? f.before_image || null : null }, "Added to the gallery.")) setF(blank); }}>
        <h2 className="text-xl font-semibold">Add a picture</h2><Field label="Title" name="title" value={f.title} error={fields.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        <label className="block"><span className="mb-1.5 block text-[0.95rem] text-silver">Category</span><select className="field" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{["Fades", "Beards", "Classic", "Modern", "Before and after"].map((c) => <option key={c}>{c}</option>)}</select></label>
        {pair && <Picture label="Before" value={f.before_image} error={fields.before_image} set={(u) => setF((o) => ({ ...o, before_image: u }))} />}<Picture label={pair ? "After" : "Picture"} value={f.image} error={fields.image} set={(u) => setF((o) => ({ ...o, image: u }))} />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-[#d3b27c]" checked={f.tall} onChange={(e) => setF({ ...f, tall: e.target.checked })} />Show it tall</label>
        <p className="text-ash">Only add photographs that the client has agreed to.</p>{bad && !Object.keys(fields).length && <Notice bad>{bad}</Notice>}<Button small main type="submit" busy={busy}>Add to gallery</Button>
      </form>
      <ul className="grid grid-cols-2 gap-5 md:grid-cols-4 lg:col-span-8">{shots.map((s) => <li key={s.id}>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={s.image} alt="" loading="lazy" className="plinth aspect-square w-full rounded-[3px] object-cover" /><p className="mt-2 leading-tight">{s.title}</p><p className="text-ash">{s.category}</p>{ask === s.id ? <button type="button" disabled={busy} className="link min-h-11 text-rust" onClick={() => act({ op: "gallery-delete", id: s.id }, "Removed from the gallery.")}>Remove for good</button> : <button type="button" className="link min-h-11" aria-label={`Remove ${s.title}`} onClick={() => setAsk(s.id)}>Remove</button>}</li>)}</ul>
    </div>
  );
}
