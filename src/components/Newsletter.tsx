"use client";
import { useState } from "react";
import { send } from "@/lib/api";
import { Button, Field, Notice } from "./ui";
export function Newsletter() {
  const [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string>(), [done, setDone] = useState(false);
  if (done) return <Notice>You are on the list. We write about once a month.</Notice>;
  return (
    <form noValidate onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await send("/api/newsletter", { email }); setBusy(false); if (r.ok) setDone(true); else setError(r.error); }}>
      <Field label="Monthly letter: new cuts, quiet hours, offers" type="email" name="email" autoComplete="email" placeholder="you@example.com" value={email} error={error} onChange={(e) => { setEmail(e.target.value); setError(undefined); }} />
      <Button type="submit" busy={busy} small className="mt-3">Sign up</Button>
    </form>
  );
}
