import { z } from "zod";
import { currentUser } from "@/server/auth";
import { q } from "@/server/db";
import { failure, need, phone, post, reply, text } from "@/server/http";

export async function GET() {
  try {
    const u = await currentUser();
    if (!u) return reply({ user: null, saved: [], wishlist: [] });
    const [saved, wishlist] = await Promise.all([q<{ slug: string }>("select slug from saved_styles where user_id=$1", [u.id]), q<{ product_id: string }>("select product_id from wishlist where user_id=$1", [u.id])]);
    return reply({ user: { name: u.name, email: u.email, phone: u.phone, role: u.role, points: u.points, favourite: u.favourite_barber }, saved: saved.map((s) => s.slug), wishlist: wishlist.map((w) => w.product_id) });
  } catch (e) { return failure(e); }
}
export const POST = post(z.object({ name: text(80, "Your name"), phone: phone.or(z.literal("")), favourite: z.string().max(60).nullable() }), async (d) => {
  const u = await need();
  await q("update users set name=$1,phone=$2,favourite_barber=(select id from barbers where id=$3) where id=$4", [d.name, d.phone, d.favourite, u.id]);
});
