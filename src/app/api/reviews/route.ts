import { z } from "zod";
import { q } from "@/server/db";
import { Fail, need, post } from "@/server/http";
/** Only a finished visit can be reviewed, once, and staff approve it before it shows. */
export const POST = post(z.object({ booking: z.uuid(), rating: z.number().int().min(1, "Choose a rating.").max(5), body: z.string().trim().min(3, "Say a few words.").max(600) }), async (d) => {
  const u = await need();
  const r = await q("insert into reviews (barber_id,booking_id,user_id,name,rating,body) select barber_id,id,$2,split_part($3,' ',1),$4,$5 from bookings where id=$1 and user_id=$2 and status='completed' on conflict do nothing returning id", [d.booking, u.id, u.name, d.rating, d.body]);
  if (!r.length) throw new Fail("You can review a visit once, after it is finished.", 409);
});
