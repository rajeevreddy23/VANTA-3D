import "server-only";
import { randomBytes, scrypt as _scrypt, timingSafeEqual } from "node:crypto";
export const scrypt = (p: string, salt: string) => new Promise<Buffer>((ok, no) => _scrypt(p, salt, 64, (e, k) => (e ? no(e) : ok(k))));
export async function hashPassword(p: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await scrypt(p, salt)).toString("hex")}`;
}
export async function checkPassword(p: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = await scrypt(p, salt), b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
