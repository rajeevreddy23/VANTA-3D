"use client";
import Link from "next/link";
import { useState } from "react";
import { money, shortDate } from "@/data/studio";
type Day = { day: string; visits: number; shop: number };
/** One series, one axis, exact numbers on hover, focus and in the table below. */
export function Overview({ days, top, k }: { days: Day[]; top: { name: string; n: number; cents: number }[]; k: { today: number; ahead: number; ahead_cents: number; clients: number; missed: number; done: number; low: number; waiting: number } }) {
  const [on, setOn] = useState<number | null>(null), sum = days.reduce((n, d) => n + d.visits + d.shop, 0), max = Math.max(...days.map((d) => d.visits + d.shop)), rough = 10 ** Math.floor(Math.log10(Math.max(max, 100))), ceil = [1, 2, 5, 10].map((m) => m * rough).find((v) => v >= max) ?? max;
  const d = on === null ? null : days[on], best = Math.max(1, ...top.map((t) => t.cents));
  const tiles: [string, string, string?][] = [["Today", `${k.today} booked`, "/admin?tab=appointments"], ["Ahead", `${k.ahead} booked, ${money(k.ahead_cents)}`], ["Finished, 30 days", `${k.done}${k.done + k.missed ? `, ${Math.round((k.missed / (k.done + k.missed)) * 100)}% missed` : ""}`], ["Customers", String(k.clients), "/admin?tab=customers"], ["Low stock", `${k.low} ${k.low === 1 ? "product" : "products"}`, "/admin?tab=products"], ["Reviews to read", String(k.waiting), "/admin?tab=reviews"]];
  return (
    <div className="space-y-14">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 xl:grid-cols-6">{tiles.map(([t, v, h]) => <div key={t} className="border-t border-iron pt-3"><dt className="text-ash">{h ? <Link className="link-quiet" href={h}>{t}</Link> : t}</dt><dd className="mt-1 text-xl font-semibold">{v}</dd></div>)}</dl>
      <section aria-labelledby="takings">
        <h2 id="takings" className="text-ash">Takings, last 30 days</h2><p className="display mt-2 text-5xl">{money(sum)}</p>
        <p className="mt-2 min-h-7 text-silver" aria-live="polite">{d ? `${shortDate(d.day)}: ${money(d.visits + d.shop)}, of which ${money(d.visits)} visits and ${money(d.shop)} shop` : sum ? "Finished visits and paid orders. Point at a day for the split." : "Nothing yet. Takings appear when a visit is marked as finished or an order is paid."}</p>
        <div className="mt-6 grid grid-cols-[auto_1fr] gap-x-3">
          <div aria-hidden className="flex h-56 flex-col justify-between text-right text-[0.9rem] leading-none text-ash"><span>{money(ceil)}</span><span>{money(ceil / 2)}</span><span>$0</span></div>
          <div className="relative h-56 border-b border-[#4a4b52]" onPointerLeave={() => setOn(null)}>
            <span aria-hidden className="absolute inset-x-0 top-0 border-t border-iron" /><span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-iron" />
            <div className="absolute inset-0 flex items-stretch">{days.map((x, i) => { const v = x.visits + x.shop; return <button key={x.day} type="button" aria-label={`${shortDate(x.day)}, ${money(v)}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={() => setOn(i)} className="flex min-w-0 flex-1 items-end justify-center px-px"><span className={`block w-full max-w-6 rounded-t-[4px] transition-colors ${on === i ? "bg-paper" : "bg-gold"}`} style={{ height: v ? `max(3px, ${(v / ceil) * 100}%)` : 0 }} /></button>; })}</div>
          </div>
          <span /><div aria-hidden className="mt-2 flex justify-between text-[0.9rem] text-ash"><span>{shortDate(days[0].day)}</span><span>{shortDate(days[days.length - 1].day)}</span></div>
        </div>
        <details className="mt-6"><summary className="min-h-11 cursor-pointer text-silver">Show as a table</summary><div className="overflow-x-auto"><table className="mt-2 w-full max-w-xl text-left"><thead className="text-ash"><tr><th className="py-2 font-normal">Day</th><th className="font-normal">Visits</th><th className="font-normal">Shop</th><th className="font-normal">Total</th></tr></thead><tbody>{days.filter((x) => x.visits + x.shop).map((x) => <tr key={x.day} className="border-t border-iron"><td className="py-2">{shortDate(x.day)}</td><td>{money(x.visits)}</td><td>{money(x.shop)}</td><td>{money(x.visits + x.shop)}</td></tr>)}</tbody></table></div></details>
      </section>
      <section><h2 className="text-xl font-semibold">Best services, last 30 days</h2>{top.length ? <ul className="mt-5 max-w-3xl space-y-4">{top.map((t) => <li key={t.name}><p className="flex justify-between gap-4"><span>{t.name}</span><span className="text-silver">{money(t.cents)} from {t.n} {t.n === 1 ? "visit" : "visits"}</span></p><div aria-hidden className="mt-1.5 h-2"><div className="h-full rounded-r-[4px] bg-gold" style={{ width: `${(t.cents / best) * 100}%` }} /></div></li>)}</ul> : <p className="mt-3 text-silver">No finished visits in this period.</p>}</section>
    </div>
  );
}
