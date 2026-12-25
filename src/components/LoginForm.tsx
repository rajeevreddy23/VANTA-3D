"use client";
import Image from "next/image";
import { useState, type FormEvent } from "react";
import { send } from "@/lib/api";
import { Button, Field, Lines, Notice } from "./ui";
export function LoginForm({ next, fresh }: { next: string | null; fresh: boolean }) {
  const [signup, setSignup] = useState(fresh), [f, setF] = useState({ name: "", email: "", phone: "", password: "" }), [errors, setErrors] = useState<Record<string, string>>({}), [bad, setBad] = useState(""), [busy, setBusy] = useState(false), [show, setShow] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((o) => ({ ...o, [k]: e.target.value })); setErrors((o) => ({ ...o, [k]: "" })); };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setBad(""); setErrors({});
    const r = await send("/api/auth", signup ? { action: "signup", ...f } : { action: "login", email: f.email, password: f.password });
    // A full load, so every part of the page knows who is here. /login then sends staff to admin and everyone else to their account.
    if (r.ok) { location.assign(next ?? "/login"); return; }
    setBusy(false); setErrors(r.fields); if (!Object.keys(r.fields).length) setBad(r.error);
  };
  return (
    <div className="grid min-h-[100svh] lg:grid-cols-2">
      <div className="wrap flex flex-col justify-center pb-16 pt-28">
        <div className="w-full max-w-md">
          <Lines key={String(signup)} as="h1" lines={[signup ? "Join VANTA" : "Welcome back"]} className="display display-lg" />
          <p className="mt-4 text-silver">{signup ? "Keep your looks, your bookings and your points in one place." : "Log in to see your bookings and saved looks."}</p>
          <div className="mt-8 flex gap-2" role="group" aria-label="Log in or sign up"><button type="button" className="chip" aria-pressed={!signup} onClick={() => { setSignup(false); setBad(""); setErrors({}); }}>Log in</button><button type="button" className="chip" aria-pressed={signup} onClick={() => { setSignup(true); setBad(""); setErrors({}); }}>Create an account</button></div>
          <form noValidate onSubmit={submit} className="mt-8 space-y-5">
            {bad && <Notice bad>{bad}</Notice>}
            {signup && <Field label="Name" name="name" autoComplete="name" value={f.name} error={errors.name} onChange={set("name")} />}
            <Field label="Email" name="email" type="email" autoComplete="email" value={f.email} error={errors.email} onChange={set("email")} />
            {signup && <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" value={f.phone} error={errors.phone} onChange={set("phone")} />}
            <div><Field label="Password" name="password" type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} value={f.password} error={errors.password} hint={signup ? "At least 10 characters." : undefined} onChange={set("password")} />
              <label className="mt-1 flex min-h-11 w-fit items-center gap-3 text-silver"><input type="checkbox" className="size-5 accent-[#d3b27c]" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label></div>
            <Button main type="submit" busy={busy}>{signup ? "Create account" : "Log in"}</Button>
          </form>
        </div>
      </div>
      <div className="plinth relative max-lg:hidden"><Image src="/looks/side-part-side.webp" alt="" fill sizes="50vw" className="object-contain object-bottom" /></div>
    </div>
  );
}
