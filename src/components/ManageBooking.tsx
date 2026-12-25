"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STUDIO, clock, longDate } from "@/data/studio";
import { send } from "@/lib/api";
import { useToast } from "@/lib/store";
import { TimePicker, type When } from "./TimePicker";
import { Button, Notice } from "./ui";
export function ManageBooking({ code, token, service, barber, open }: { code: string; token: string; service: string; barber: string; open: boolean }) {
  const [mode, setMode] = useState<"" | "move" | "cancel">(""), [when, setWhen] = useState<When | null>(null), [busy, setBusy] = useState(false), [bad, setBad] = useState(""), [n, setN] = useState(0), router = useRouter(), say = useToast((s) => s.say);
  if (!open) return <div className="mt-8 max-w-2xl"><Notice>Changes close {STUDIO.cancelHours} hours before the appointment. Call <a className="link" href={`tel:${STUDIO.phone.replace(/\D/g, "")}`}>{STUDIO.phone}</a> and we will help.</Notice></div>;
  const act = async (body: object, text: string) => {
    setBusy(true); setBad("");
    const r = await send(`/api/bookings/${code}`, { ...body, key: token });
    setBusy(false);
    if (!r.ok) { setBad(r.error); setWhen(null); setN((x) => x + 1); return; }
    setMode(""); say({ text }); router.replace(`/booking/${code}?key=${encodeURIComponent(token)}`); router.refresh();
  };
  return (
    <div className="mt-8">
      {!mode && <div className="flex flex-wrap gap-3"><Button onClick={() => { setBad(""); setMode("move"); }}>Change the time</Button><Button onClick={() => { setBad(""); setMode("cancel"); }}>Cancel booking</Button></div>}
      {bad && <div className="my-6 max-w-2xl"><Notice bad>{bad}</Notice></div>}
      {mode === "cancel" && <div className="max-w-2xl rounded-[4px] bg-coal p-6"><p className="text-lg">Cancel this appointment? The time goes back in the diary straight away.</p><div className="mt-5 flex flex-wrap gap-3"><Button busy={busy} onClick={() => act({ action: "cancel" }, "Your booking is cancelled.")}>Yes, cancel it</Button><Button disabled={busy} onClick={() => setMode("")}>Keep it</Button></div></div>}
      {mode === "move" && <div className="max-w-5xl"><h2 className="display display-md mb-6">Pick a new time</h2><TimePicker service={service} barber={barber} value={when} onPick={setWhen} refresh={n} /><div className="mt-8 flex flex-wrap gap-3"><Button main busy={busy} disabled={!when} onClick={() => when && act({ action: "move", ...when }, `Moved to ${longDate(when.day)} at ${clock(when.start)}.`)}>{when ? `Move to ${clock(when.start)}` : "Pick a time"}</Button><Button disabled={busy} onClick={() => setMode("")}>Keep the old time</Button></div></div>}
    </div>
  );
}
