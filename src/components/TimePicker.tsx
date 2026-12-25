"use client";
import { useEffect, useState } from "react";
import { clock, longDate } from "@/data/studio";
import { Button, Notice } from "./ui";

export type When = { day: string; start: number };
const WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const parts = (iso: string) => { const d = new Date(`${iso}T12:00:00Z`); return { week: d.getUTCDay(), date: d.getUTCDate(), month: d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" }) }; };
async function read<T>(url: string, signal: AbortSignal): Promise<T> {
  const r = await fetch(url, { signal }), d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "The diary did not load.");
  return d as T;
}
/** Days and times straight from the diary. Pass a changing `refresh` to ask again after a clash. */
export function TimePicker({ service, barber, value, onPick, refresh = 0 }: { service: string; barber: string; value: When | null; onPick: (w: When | null) => void; refresh?: number }) {
  const [page, setPage] = useState(0), [days, setDays] = useState<Record<string, number> | null>(null), [day, setDay] = useState<string | null>(value?.day ?? null);
  const [times, setTimes] = useState<number[] | null>(null), [error, setError] = useState<string | null>(null), [again, setAgain] = useState(0);
  const base = `/api/availability?service=${encodeURIComponent(service)}&barber=${encodeURIComponent(barber)}`;
  useEffect(() => {
    const c = new AbortController();
    setDays(null); setError(null);
    read<{ days: Record<string, number> }>(`${base}&page=${page}`, c.signal).then((d) => {
      setDays(d.days);
      setDay((old) => (old && d.days[old] ? old : Object.keys(d.days).find((k) => d.days[k] > 0) ?? null));
    }).catch((e) => { if (!c.signal.aborted) setError(e.message); });
    return () => c.abort();
  }, [base, page, again, refresh]);
  useEffect(() => {
    if (!day) { setTimes([]); return; }
    const c = new AbortController();
    setTimes(null);
    read<{ times: number[] }>(`${base}&day=${day}`, c.signal).then((d) => setTimes(d.times)).catch((e) => { if (!c.signal.aborted) setError(e.message); });
    return () => c.abort();
  }, [base, day, again, refresh]);
  if (error) return <div className="space-y-4"><Notice bad>{error}</Notice><Button small onClick={() => setAgain((n) => n + 1)}>Try again</Button></div>;
  const list = days ? Object.keys(days) : [], months = [...new Set(list.map((d) => parts(d).month))].join(" and ");
  const blocks: [string, number[]][] = times ? ([["Morning", times.filter((t) => t < 720)], ["Afternoon", times.filter((t) => t >= 720 && t < 1020)], ["Evening", times.filter((t) => t >= 1020)]] as [string, number[]][]).filter((b) => b[1].length) : [];
  return (
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-2">
      <div>
        <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
          <p className="text-lg font-semibold">{months || "Loading days"}</p>
          <div className="flex gap-2">
            <button type="button" className="chip" disabled={page === 0} style={{ opacity: page === 0 ? 0.35 : 1 }} aria-label="Earlier dates" onClick={() => { onPick(null); setPage(0); }}>←</button>
            <button type="button" className="chip" disabled={page === 1} style={{ opacity: page === 1 ? 0.35 : 1 }} aria-label="Later dates" onClick={() => { onPick(null); setPage(1); }}>→</button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center" aria-busy={!days}>
          {WEEK.map((w) => <span key={w} className="pb-1 text-[0.95rem] text-ash">{w}</span>)}
          {list.length > 0 && Array.from({ length: parts(list[0]).week }, (_, i) => <span key={`x${i}`} />)}
          {list.map((d) => <button key={d} type="button" disabled={!days![d]} aria-pressed={d === day} aria-label={`${longDate(d)}, ${days![d] ? "open" : "nothing free"}`} onClick={() => { setDay(d); onPick(null); }} className={`grid h-12 place-items-center rounded-[3px] border transition-colors ${d === day ? "border-paper bg-paper text-ink" : days![d] ? "border-iron hover:border-silver" : "border-transparent text-[#66686f] line-through"}`}>{parts(d).date}</button>)}
          {!days && Array.from({ length: 28 }, (_, i) => <span key={i} className="pulse h-12 rounded-[3px] bg-coal" />)}
        </div>
      </div>
      <div aria-live="polite" aria-busy={!times}>
        <p className="mb-3 flex min-h-11 items-center text-lg font-semibold">{day ? longDate(day) : "No free days here"}</p>
        {!times && <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{Array.from({ length: 12 }, (_, i) => <span key={i} className="pulse h-11 rounded-[3px] bg-coal" />)}</div>}
        {times && !times.length && <p className="text-silver">Nothing is free. Try later dates or another barber.</p>}
        {blocks.map(([name, t]) => (
          <div key={name} role="group" aria-label={name} className="mb-5"><p className="mb-2 text-ash">{name}</p>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">{t.map((m) => <button key={m} type="button" className="chip !px-1 text-center" aria-pressed={value?.day === day && value?.start === m} onClick={() => onPick({ day: day!, start: m })}>{clock(m)}</button>)}</div>
          </div>
        ))}
        <p className="text-[0.95rem] text-ash">Times are New York time.</p>
      </div>
    </div>
  );
}
