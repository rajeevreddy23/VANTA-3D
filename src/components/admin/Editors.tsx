"use client";
import { useState } from "react";
import { STYLES } from "@/data/styles";
import { money, productImage } from "@/data/studio";
import { Button, Field, Notice } from "../ui";
import { upload, useAct } from "./use";

type Kind = "id" | "text" | "area" | "words" | "int" | "money" | "date" | "bool" | "picture";
type F = [key: string, label: string, kind: Kind, hint?: string];
type Row = Record<string, unknown>;
const slug = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const show = (v: unknown, k: Kind) => (k === "words" ? ((v as string[]) ?? []).join(", ") : k === "money" ? (v === undefined ? "" : String((v as number) / 100)) : v === null || v === undefined ? "" : String(v));
function read(v: string, k: Kind): unknown {
  if (k === "words") return v.split(",").map((x) => x.trim()).filter(Boolean);
  if (k === "money") return v.trim() ? Math.round(Number(v) * 100) : -1;
  if (k === "int") return v.trim() ? Number(v) : -1;
  if (k === "date") return v || null;
  return v;
}
export function Picture({ value, set, label, error }: { value: string; set: (u: string) => void; label: string; error?: string }) {
  const [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  return (
    <div><span className="mb-1.5 block text-[0.95rem] text-silver">{label}</span>
      <div className="flex items-center gap-4">{/* eslint-disable-next-line @next/next/no-img-element */}{value && <img src={value} alt="" className="plinth size-20 rounded-[3px] object-cover" />}
        <label className="btn btn-line btn-sm cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold">{busy ? "Uploading" : value ? "Replace picture" : "Upload picture"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); setBad(""); const r = await upload(f); setBusy(false); if (r.ok) set(r.data.url); else setBad(r.error); }} /></label></div>
      {(bad || error) && <p role="alert" className="mt-1.5 text-rust">{bad || error}</p>}</div>
  );
}
function Form({ op, fields, start, fresh, close }: { op: string; fields: F[]; start: Row; fresh: boolean; close: () => void }) {
  const [v, setV] = useState<Row>(() => Object.fromEntries(fields.map(([k, , t]) => [k, t === "bool" ? (start[k] ?? true) : show(start[k], t)]))), { act, busy, fields: errors, bad } = useAct(), key = fields[0][0];
  const set = (k: string, x: unknown) => setV((o) => ({ ...o, [k]: x, ...(fresh && k === "name" && key === "id" && (!o.id || o.id === slug(String(o.name))) ? { id: slug(String(x)) } : {}) }));
  return (
    <form noValidate className="grid grid-cols-1 gap-5 py-6 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const body: Row = { op, fresh }; for (const [k, , t] of fields) body[k] = t === "bool" ? v[k] : t === "picture" ? v[k] || null : read(String(v[k]), t); if (await act(body, "Saved.")) close(); }}>
      {fields.map(([k, label, t, hint]) => {
        const err = errors[k] ?? Object.entries(errors).find(([x]) => x.startsWith(`${k}.`))?.[1];
        if (t === "bool") return <label key={k} className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" className="size-5 accent-[#d3b27c]" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>;
        if (t === "picture") return <Picture key={k} label={label} value={String(v[k])} set={(u) => set(k, u)} error={err} />;
        return <div key={k} className={t === "area" ? "sm:col-span-2" : ""}><Field label={label} name={k} hint={hint} error={err} area={t === "area"} readOnly={t === "id" && !fresh} type={t === "date" ? "date" : "text"} inputMode={t === "int" ? "numeric" : t === "money" ? "decimal" : undefined} value={String(v[k])} onChange={(e) => set(k, e.target.value)} /></div>;
      })}
      {bad && <div className="sm:col-span-2"><Notice bad>{bad}</Notice></div>}
      <div className="flex gap-3 sm:col-span-2"><Button main small type="submit" busy={busy}>Save</Button><Button small onClick={close}>Close</Button></div>
    </form>
  );
}
function List({ op, noun, fields, items, line }: { op: string; noun: string; fields: F[]; items: Row[]; line: (r: Row) => string }) {
  const [open, setOpen] = useState<string | null>(null), key = fields[0][0];
  return (
    <div className="max-w-4xl">
      {open === "+" ? <div className="mb-6 rounded-[4px] bg-coal px-5"><Form op={op} fields={fields} start={{}} fresh close={() => setOpen(null)} /></div> : <Button small className="mb-6" onClick={() => setOpen("+")}>Add {noun}</Button>}
      <ul className="border-t border-iron">{items.map((r) => { const id = String(r[key]); return (
        <li key={id} className="border-b border-iron"><div className="flex flex-wrap items-center justify-between gap-3 py-4"><div className={r.active ? "" : "text-ash"}><p className="font-semibold">{String(r.name ?? r.title)}{!r.active && " (hidden)"}</p><p className="text-silver">{line(r)}</p></div><Button small aria-expanded={open === id} aria-label={`Edit ${String(r.name ?? r.title)}`} onClick={() => setOpen(open === id ? null : id)}>{open === id ? "Close" : "Edit"}</Button></div>
          {open === id && <Form op={op} fields={fields} start={r} fresh={false} close={() => setOpen(null)} />}</li>); })}</ul>
      {!items.length && <p className="py-4 text-silver">None yet.</p>}
    </div>
  );
}
const ID: F = ["id", "ID in the web address", "id", "Filled in from the name. It cannot change later."];
type P = { items: object[] };
export const ServicesEditor = ({ items }: P) => <List op="service" noun="a service" items={items as Row[]} line={(r) => `${money(r.price_cents as number)}, ${r.minutes} minutes`} fields={[ID, ["name", "Name", "text"], ["price_cents", "Price in dollars", "money"], ["minutes", "Minutes", "int"], ["line", "Short line", "text"], ["includes", "What is included", "words", "Separate with commas."], ["description", "Description", "area"], ["image", "Picture", "picture"], ["active", "Show on the site", "bool"]]} />;
export const BarbersEditor = ({ items }: P) => <List op="barber" noun="a barber" items={items as Row[]} line={(r) => String(r.title)} fields={[ID, ["name", "Name", "text"], ["title", "Title", "text"], ["years", "Years of experience", "int"], ["specialties", "Specialties", "words", "Separate with commas. The first one shows on cards."], ["login", "Their account email", "text", "Lets them see and manage their own diary. They sign up first."], ["portfolio", "Portfolio cuts", "words", `Separate with commas. For example ${STYLES.slice(0, 3).map((s) => s.slug).join(", ")}.`], ["photo", "Portrait", "picture"], ["bio", "Bio", "area"], ["active", "Taking bookings", "bool"]]} />;
export const ProductsEditor = ({ items }: P) => <List op="product" noun="a product" items={(items as (Row & { id: string; image: string | null })[]).map((r) => ({ ...r, image: productImage(r) }))} line={(r) => `${money(r.price_cents as number)}. ${r.stock ? `${r.stock} in stock${(r.stock as number) <= 5 ? ", running low" : ""}` : "Sold out"}`} fields={[ID, ["name", "Name", "text"], ["price_cents", "Price in dollars", "money"], ["stock", "Stock", "int"], ["category", "Category", "text"], ["size", "Size", "text"], ["line", "Short line", "text"], ["image", "Picture", "picture"], ["description", "Description", "area"], ["how", "How to use it", "area"], ["active", "Show in the shop", "bool"]]} />;
export const OffersEditor = ({ items }: P) => <List op="offer" noun="an offer" items={items as Row[]} line={(r) => `${r.code}: ${r.percent}% off${r.min_points ? `, needs ${r.min_points} points` : ""}`} fields={[["code", "Code", "id", "3 to 20 letters and numbers."], ["title", "Title", "text"], ["percent", "Percent off", "int"], ["min_points", "Points it costs", "int", "0 means anyone can use it."], ["expires_on", "Last day (optional)", "date"], ["description", "Description", "area"], ["active", "Active", "bool"]]} />;
