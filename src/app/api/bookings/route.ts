import { z } from "zod";
import { styleBySlug } from "@/data/styles";
import { currentUser, limited } from "@/server/auth";
import { createBooking } from "@/server/booking";
import { Fail, day, email, ip, phone, post, text } from "@/server/http";
export const POST = post(z.object({
  service: text(60, "A service"), barber: text(60, "A barber"), day, start: z.number().int().min(0).max(1439),
  name: text(80, "Your name"), email, phone, notes: z.string().trim().max(500, "Keep notes under 500 characters.").default(""), style: z.string().max(60).optional(), offer: z.string().trim().max(30).optional(),
}), async (d, req) => {
  if (await limited(`book:${ip(req)}`, 12, 60)) throw new Fail("That is a lot of bookings in one hour. Call us and we will sort it out.", 429);
  const u = await currentUser();
  const { booking: b, mailed } = await createBooking({ ...d, style: d.style && styleBySlug(d.style) ? d.style : undefined, offer: d.offer || undefined }, u?.id ?? null);
  return { ref: b.ref, key: b.manage_token, mailed };
});
