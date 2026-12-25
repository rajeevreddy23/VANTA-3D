"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { send } from "@/lib/api";
import { useToast } from "@/lib/store";
/** Sends one change, says what happened and reloads the figures. */
export function useAct() {
  const [busy, setBusy] = useState(false), [fields, setFields] = useState<Record<string, string>>({}), [bad, setBad] = useState(""), router = useRouter(), say = useToast((s) => s.say);
  const act = async (body: object, done: string) => {
    setBusy(true); setBad(""); setFields({});
    const r = await send("/api/admin", body);
    setBusy(false);
    if (r.ok) { say({ text: done }); router.refresh(); return true; }
    setFields(r.fields); setBad(r.error); say({ text: r.error });
    return false;
  };
  return { act, busy, fields, bad };
}
export async function upload(file: File) { const f = new FormData(); f.set("image", file); return send<{ url: string }>("/api/admin/upload", f); }
