"use client";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { styleBySlug, styleImage } from "@/data/styles";
import { STUDIO, clock, longDate, money } from "@/data/studio";
import { send } from "@/lib/api";
import { useAccount } from "@/lib/store";
import { TimePicker, type When } from "./TimePicker";
import { Button, Field, Lines, Notice } from "./ui";

type S = { id: string; name: string; line: string; minutes: number; price_cents: number };
type B = { id: string; name: string; photo: string | null; known: string };
const STEPS = ["Service", "Barber", "Time", "Your details", "Check and confirm"];
export function BookingFlow({ services, barbers }: { services: S[]; barbers: B[] }) {
  const q = useSearchParams(), router = useRouter(), user = useAccount((s) => s.user), head = useRef<HTMLHeadingElement>(null), moved = useRef(false);
  const [service, setService] = useState(() => services.find((s) => s.id === q.get("service"))?.id ?? ""), [barber, setBarber] = useState(() => barbers.find((b) => b.id === q.get("barber"))?.id ?? "");
  const [when, setWhen] = useState<When | null>(() => { const d = q.get("day"), t = q.get("start"); return d && /^\d{4}-\d\d-\d\d$/.test(d) && t && /^\d{1,4}$/.test(t) ? { day: d, start: +t } : null; });
  const [step, setStep] = useState(() => (!service ? 0 : !barber ? 1 : !when ? 2 : 3)), [f, setF] = useState({ name: "", email: "", phone: "", notes: "", offer: q.get("offer") ?? "" });
  const [errors, setErrors] = useState<Record<string, string>>({}), [bad, setBad] = useState<string | null>(null), [busy, setBusy] = useState(false), [refresh, setRefresh] = useState(0);
  const s = services.find((x) => x.id === service), b = barbers.find((x) => x.id === barber), style = styleBySlug(q.get("style") ?? "");
  useEffect(() => { if (user) setF((o) => ({ ...o, name: o.name || user.name, email: o.email || user.email, phone: o.phone || user.phone })); }, [user]);
  useEffect(() => { if (moved.current) { head.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); } }, [step]);
  const go = (n: number) => { moved.current = true; setBad(null); setStep(n); };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((o) => ({ ...o, [k]: e.target.value })); setErrors((o) => ({ ...o, [k]: "" })); };
  const details = (e: FormEvent) => {
    e.preventDefault();
    const x: Record<string, string> = {};
    if (!f.name.trim()) x.name = "Your name is required.";
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = "Enter a valid email address.";
    if (!/^[+()\d\s.-]{7,20}$/.test(f.phone.trim())) x.phone = "Enter a valid phone number.";
    setErrors(x);
    if (Object.keys(x).length) document.querySelector<HTMLElement>(`[name="${Object.keys(x)[0]}"]`)?.focus(); else go(4);
  };
  const confirm = async () => {
    if (!when) return;
    setBusy(true); setBad(null);
    const r = await send<{ ref: string; key: string; mailed: boolean }>("/api/bookings", { service, barber, ...when, name: f.name, email: f.email.trim(), phone: f.phone, notes: f.notes, style: style?.slug, offer: f.offer.trim() || undefined });
    if (r.ok) { router.push(`/booking/${r.data.ref}?key=${encodeURIComponent(r.data.key)}&new=${r.data.mailed ? "mailed" : "1"}`); return; }
    setBusy(false);
    if (Object.keys(r.fields).length) { setErrors(r.fields); go(3); }
    if (r.status === 409 && /time/i.test(r.error)) { setWhen(null); setRefresh((n) => n + 1); go(2); }
    setBad(r.error);
  };
  const done = [!!s, !!barber, !!when, !!(f.name && f.email && f.phone), false], reach = (i: number) => done.slice(0, i).every(Boolean);
  return (
    <div className="wrap pb-24 pt-28">
      <Lines as="h1" lines={["Book a chair"]} className="display display-lg" />
      <ol className="rail mt-8 gap-2" aria-label="Steps">{STEPS.map((t, i) => <li key={t} className="shrink-0"><button type="button" className="chip" aria-current={i === step ? "step" : undefined} aria-pressed={i === step} disabled={!reach(i)} style={{ opacity: reach(i) ? 1 : 0.45 }} onClick={() => go(i)}>{t}</button></li>)}</ol>
      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <h2 ref={head} tabIndex={-1} className="display display-md mb-6 outline-none">{["What are you in for?", "Who should cut it?", "When suits you?", "How do we reach you?", "All correct?"][step]}</h2>
          {bad && <div className="mb-6"><Notice bad>{bad}</Notice></div>}
          {step === 0 && <ul className="border-t border-iron">{services.map((x) => (
            <li key={x.id} className="border-b border-iron"><button type="button" aria-pressed={x.id === service} onClick={() => { if (x.id !== service) setWhen(null); setService(x.id); go(barber ? 2 : 1); }} className={`grid w-full grid-cols-[1fr_auto] gap-x-6 py-4 text-left transition-colors hover:text-gold ${x.id === service ? "text-gold" : ""}`}><span className="text-xl font-semibold">{x.name}</span><span className="text-xl">{money(x.price_cents)}</span><span className="text-silver">{x.line}</span><span className="text-silver">{x.minutes} min</span></button></li>))}</ul>}
          {step === 1 && <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <button type="button" aria-pressed={barber === "any"} onClick={() => { if (barber !== "any") setWhen(null); setBarber("any"); go(2); }} className={`flex flex-col justify-end rounded-[4px] border p-5 text-left ${barber === "any" ? "border-gold" : "border-iron hover:border-silver"}`}><span className="text-xl font-semibold">Anyone free</span><span className="text-silver">Shows the most times</span></button>
            {barbers.map((x) => <button key={x.id} type="button" aria-pressed={x.id === barber} onClick={() => { if (x.id !== barber) setWhen(null); setBarber(x.id); go(2); }} className={`rounded-[4px] border p-2 text-left ${x.id === barber ? "border-gold" : "border-iron hover:border-silver"}`}><span className="plinth relative block aspect-square overflow-hidden rounded-[3px]">{x.photo && <Image src={x.photo} alt="" fill sizes="(max-width: 768px) 50vw, 20vw" className="object-cover object-bottom" />}</span><span className="block px-2 pb-2 pt-3"><span className="block text-lg font-semibold">{x.name}</span><span className="text-silver">{x.known}</span></span></button>)}
          </div>}
          {step === 2 && s && <><TimePicker service={service} barber={barber || "any"} value={when} onPick={setWhen} refresh={refresh} /><Button main className="mt-8" disabled={!when} onClick={() => go(3)}>{when ? `Continue with ${clock(when.start)}` : "Pick a time to continue"}</Button></>}
          {step === 3 && <form noValidate onSubmit={details} className="grid max-w-2xl gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Name" name="name" autoComplete="name" value={f.name} error={errors.name} onChange={set("name")} /></div>
            <Field label="Email" name="email" type="email" autoComplete="email" value={f.email} error={errors.email} onChange={set("email")} />
            <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={f.phone} error={errors.phone} onChange={set("phone")} hint="Only used if something changes on the day." />
            <div className="sm:col-span-2"><Field area label="Anything we should know (optional)" name="notes" maxLength={500} value={f.notes} error={errors.notes} onChange={set("notes")} /></div>
            <Field label="Offer code (optional)" name="offer" autoCapitalize="characters" value={f.offer} error={errors.offer} onChange={set("offer")} />
            <div className="sm:col-span-2"><Button main type="submit">Check the details</Button></div>
          </form>}
          {step === 4 && s && when && <div className="max-w-2xl">
            <dl className="border-t border-iron">{([["Service", `${s.name}, ${s.minutes} minutes`, 0], ["Barber", b?.name ?? "Whoever is free", 1], ["Time", `${longDate(when.day)} at ${clock(when.start)}`, 2], ["You", `${f.name}, ${f.email}, ${f.phone}`, 3], ...(f.offer ? [["Offer", `${f.offer.toUpperCase()}, checked when you confirm`, 3]] : [])] as [string, string, number][]).map(([k, v, n]) => <div key={k} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-4 border-b border-iron py-3"><dt className="text-ash">{k}</dt><dd className="min-w-0 break-words">{v}</dd><button type="button" className="link min-h-11" aria-label={`Change ${k.toLowerCase()}`} onClick={() => go(n)}>Change</button></div>)}</dl>
            <p className="mt-6 text-silver">You pay in the studio after the cut. Change or cancel free of charge up to {STUDIO.cancelHours} hours before.</p>
            <Button main busy={busy} className="mt-6" onClick={confirm}>Confirm booking</Button>
          </div>}
        </section>
        <aside className="lg:col-span-4" aria-label="Your booking so far">
          <div className="rounded-[4px] bg-coal p-6 lg:sticky lg:top-24">
            {style && <div className="mb-5 flex items-center gap-4"><span className="plinth relative size-20 shrink-0 overflow-hidden rounded-[3px]"><Image src={styleImage(style.slug)} alt="" fill sizes="5rem" className="object-contain object-bottom" /></span><p>Your barber will see that you picked the {style.name.toLowerCase()}.</p></div>}
            <p className="text-xl font-semibold">{s?.name ?? "No service yet"}</p>
            <p className="mt-1 text-silver">{barber === "any" ? "Any barber" : b ? `With ${b.name}` : "No barber yet"}</p>
            <p className="text-silver">{when ? `${longDate(when.day)} at ${clock(when.start)}` : "No time yet"}</p>
            {s && <p className="mt-5 flex justify-between border-t border-iron pt-4 text-lg"><span>{f.offer ? "Before your offer" : "Total"}</span><span className="font-semibold">{money(s.price_cents)}</span></p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
