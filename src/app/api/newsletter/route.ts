import { z } from "zod";
import { limited } from "@/server/auth";
import { q } from "@/server/db";
import { Fail, email, ip, post } from "@/server/http";
export const POST = post(z.object({ email }), async (d, req) => {
  if (await limited(`news:${ip(req)}`, 5, 60)) throw new Fail("Too many tries. Come back in an hour.", 429);
  await q("insert into subscribers (email) values ($1) on conflict do nothing", [d.email.toLowerCase()]);
});
