import { z } from "zod";
import { endSession, limited, register, startSession, verify } from "@/server/auth";
import { Fail, email, ip, phone, post, text } from "@/server/http";

const password = z.string().min(10, "Use at least 10 characters.").max(200);
export const POST = post(z.discriminatedUnion("action", [
  z.object({ action: z.literal("signup"), name: text(80, "Your name"), email, phone: phone.or(z.literal("")), password }),
  z.object({ action: z.literal("login"), email, password: z.string().min(1, "Enter your password.").max(200) }),
  z.object({ action: z.literal("logout") }),
]), async (d, req) => {
  if (d.action === "logout") return void (await endSession());
  if (await limited(`${d.action}:${ip(req)}`, 20, 15) || await limited(`${d.action}:${d.email.toLowerCase()}`, 8, 15)) throw new Fail("Too many attempts. Wait 15 minutes and try again.", 429);
  if (d.action === "signup") {
    const r = await register(d);
    if ("error" in r) throw new Fail(r.error, 409, { email: r.error });
    await startSession(r.id);
  } else {
    const u = await verify(d.email, d.password);
    if (!u) throw new Fail("That email and password do not match.", 401);
    await startSession(u.id);
  }
});
