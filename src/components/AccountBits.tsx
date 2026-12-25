"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/api";
import { useAccount, useToast } from "@/lib/store";
import { Button, Field, Notice } from "./ui";
export function LogOut() {
  const [busy, setBusy] = useState(false), say = useToast((s) => s.say);
  return <Button small busy={busy} onClick={async () => { setBusy(true); const r = await send("/api/auth", { action: "logout" }); if (r.ok) location.assign("/"); else { setBusy(false); say({ text: r.error }); } }}>Log out</Button>;
}
export function ProfileForm({ barbers, email, ...start }: { name: string; phone: string; email: string; favourite: string | null; barbers: { id: string; name: string }[] }) {
  const [f, setF] = useState(start), [errors, setErrors] = useState<Record<string, string>>({}), [busy, setBusy] = useState(false), say = useToast((s) => s.say), load = useAccount((s) => s.load), router = useRouter();
  return (
    <form noValidate className="grid grid-cols-1 gap-5 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErrors({}); const r = await send("/api/me", f); setBusy(false); if (r.ok) { say({ text: "Your details are saved." }); void load(); router.refresh(); } else { setErrors(r.fields); if (!Object.keys(r.fields).length) say({ text: r.error }); } }}>
      <Field label="Name" name="name" autoComplete="name" value={f.name} error={errors.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={f.phone} error={errors.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
      <Field label="Email" name="email" value={email} readOnly hint="Call the studio to change your email." />
      <label className="block"><span className="mb-1.5 block text-[0.95rem] text-silver">Favourite barber</span><select className="field" value={f.favourite ?? ""} onChange={(e) => setF({ ...f, favourite: e.target.value || null })}><option value="">No favourite</option>{barbers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <div><Button type="submit" busy={busy}>Save details</Button></div>
    </form>
  );
}
export function ReviewForm({ booking, barber }: { booking: string; barber: string }) {
  const [open, setOpen] = useState(false), [rating, setRating] = useState(0), [body, setBody] = useState(""), [bad, setBad] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  if (done) return <div className="mt-3"><Notice>Thank you. It shows on {barber}&rsquo;s page once the studio has read it.</Notice></div>;
  if (!open) return <button type="button" className="link mt-2 min-h-11 text-gold" onClick={() => setOpen(true)}>Leave a review</button>;
  return (
    <form noValidate className="mt-4 max-w-lg space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!rating) { setBad("Choose a rating."); return; } setBusy(true); setBad(""); const r = await send("/api/reviews", { booking, rating, body }); setBusy(false); if (r.ok) setDone(true); else setBad(r.error); }}>
      <fieldset><legend className="text-silver">How was it?</legend><div className="flex">{[1, 2, 3, 4, 5].map((n) => <label key={n} className={`grid size-11 cursor-pointer place-items-center rounded-[3px] text-3xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold ${n <= rating ? "text-gold" : "text-[#5d5f67]"}`}><input type="radio" name={`r-${booking}`} className="sr-only" checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} out of 5`} /><span aria-hidden>★</span></label>)}</div></fieldset>
      <Field area label="In a sentence or two" name="body" maxLength={600} value={body} onChange={(e) => setBody(e.target.value)} />
      {bad && <Notice bad>{bad}</Notice>}
      <Button small type="submit" busy={busy}>Send review</Button>
    </form>
  );
}
export function PreviewTile({ id, file, slug, name, colour, colourName }: { id: string; file: string | null; slug: string; name: string; colour: string; colourName: string }) {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), say = useToast((s) => s.say), router = useRouter();
  return (
    <figure>
      <div className="plinth relative aspect-[4/5] overflow-hidden rounded-[4px]">{file && <Image src={`/api/files/${file}`} alt={`Your saved preview: ${name}`} fill unoptimized sizes="25vw" className="object-contain" />}</div>
      <figcaption className="mt-3"><Link className="font-semibold" href={`/studio?style=${slug}&colour=${colour}`}>{name}</Link><span className="block text-silver">{colourName}</span>
        {ask ? <span className="mt-1 flex gap-4"><button type="button" disabled={busy} className="link min-h-11 text-rust" onClick={async () => { setBusy(true); const r = await send("/api/previews", { id }, "DELETE"); setBusy(false); if (r.ok) { say({ text: "Preview deleted." }); router.refresh(); } else say({ text: r.error }); }}>Delete for good</button><button type="button" className="link min-h-11" onClick={() => setAsk(false)}>Keep</button></span>
          : <span className="mt-1 flex gap-4">{file && <a className="link inline-flex min-h-11 items-center" href={`/api/files/${file}`} download={`vanta-${slug}.webp`}>Download</a>}<button type="button" className="link min-h-11" onClick={() => setAsk(true)}>Delete</button></span>}
      </figcaption>
    </figure>
  );
}
