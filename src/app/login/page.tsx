import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { currentUser } from "@/server/auth";
export const metadata: Metadata = { title: "Log in", robots: { index: false } };
/** Only paths on this site, so a link cannot send someone elsewhere after logging in. */
const safe = (n: unknown) => (typeof n === "string" && /^\/(?![/\\])[^\\\s]*$/.test(n) ? n : null);
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[]; new?: string }> }) {
  const p = await searchParams, next = safe(p.next), u = await currentUser();
  if (u) redirect(next ?? (u.role === "customer" ? "/account" : "/admin"));
  return <LoginForm next={next} fresh={!!p.new} />;
}
