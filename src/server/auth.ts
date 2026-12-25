import "server-only";
import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { q } from "./db";

const COOKIE = "vanta_session";
const DAYS = 30;
export type Role = "customer" | "barber" | "admin";
export type User = { id: string; email: string; name: string; phone: string; role: Role; points: number; favourite_barber: string | null };
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const scrypt = (p: string, salt: string) => new Promise<Buffer>((ok, no) => _scrypt(p, salt, 64, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(p: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(p, salt)).toString("hex")}`;
}
async function checkPassword(p: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = await scrypt(p, salt), b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Supabase Auth keeps the passwords when it is configured; otherwise they are hashed in our own table. */
const supa = () => (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY ? { url: process.env.SUPABASE_URL, key: process.env.SUPABASE_ANON_KEY } : null);
async function supabase(path: string, body: object) {
  const s = supa()!;
  const r = await fetch(`${s.url}/auth/v1/${path}`, { method: "POST", headers: { apikey: s.key, "content-type": "application/json" }, body: JSON.stringify(body) });
  return { ok: r.ok, data: await r.json().catch(() => ({})) as { msg?: string; error_description?: string } };
}

export async function register(input: { email: string; name: string; phone: string; password: string }): Promise<{ id: string } | { error: string }> {
  const email = input.email.toLowerCase();
  if ((await q("select 1 from users where email=$1", [email])).length) return { error: "That email already has an account. Log in instead." };
  let hash: string | null = null;
  if (supa()) {
    const r = await supabase("signup", { email, password: input.password });
    if (!r.ok) return { error: r.data.msg ?? "The account could not be created. Try again." };
  } else hash = await hashPassword(input.password);
  const [u] = await q<{ id: string }>("insert into users (email,name,phone,password_hash) values ($1,$2,$3,$4) returning id", [email, input.name, input.phone, hash]);
  return u;
}
export async function verify(emailRaw: string, password: string): Promise<{ id: string } | null> {
  const email = emailRaw.toLowerCase();
  const [u] = await q<{ id: string; password_hash: string | null }>("select id,password_hash from users where email=$1", [email]);
  if (supa() && !u?.password_hash) {
    const r = await supabase("token?grant_type=password", { email, password });
    return r.ok && u ? { id: u.id } : null;
  }
  if (!u?.password_hash) { await scrypt(password, "timing"); return null; }
  return (await checkPassword(password, u.password_hash)) ? { id: u.id } : null;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + DAYS * 864e5);
  await q("insert into sessions (token_hash,user_id,expires_at) values ($1,$2,$3)", [sha(token), userId, expires.toISOString()]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "1", path: "/", expires });
}
export async function endSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await q("delete from sessions where token_hash=$1", [sha(t)]);
  jar.delete(COOKIE);
}
export const currentUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  const [u] = await q<User>("select u.id,u.email,u.name,u.phone,u.role,u.points,u.favourite_barber from sessions s join users u on u.id=s.user_id where s.token_hash=$1 and s.expires_at>now()", [sha(t)]);
  return u ?? null;
});

/** True when the caller has made too many attempts lately. */
export async function limited(key: string, max: number, minutes: number) {
  await q("delete from attempts where at < now() - interval '1 day'");
  const [r] = await q<{ n: number }>("select count(*)::int n from attempts where key=$1 and at > now() - ($2 || ' minutes')::interval", [key, String(minutes)]);
  if (r.n >= max) return true;
  await q("insert into attempts (key) values ($1)", [key]);
  return false;
}
