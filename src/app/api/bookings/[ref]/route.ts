import { z } from "zod";
import { cancelBooking, findBooking, moveBooking } from "@/server/booking";
import { Fail, day, post } from "@/server/http";
export const POST = post(z.discriminatedUnion("action", [
  z.object({ action: z.literal("cancel"), key: z.string().max(60) }),
  z.object({ action: z.literal("move"), key: z.string().max(60), day, start: z.number().int().min(0).max(1439) }),
]), async (d, _req, ctx: { params: Promise<{ ref: string }> }) => {
  const b = await findBooking((await ctx.params).ref, d.key);
  if (!b) throw new Fail("We could not find that booking.", 404);
  if (d.action === "cancel") await cancelBooking(b); else await moveBooking(b, d.day, d.start);
});
