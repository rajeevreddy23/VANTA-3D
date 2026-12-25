import { z } from "zod";
import { styleBySlug } from "@/data/styles";
import { q } from "@/server/db";
import { Fail, need, post } from "@/server/http";
/** Hearts: hairstyles and products. */
export const POST = post(z.object({ kind: z.enum(["style", "product", "barber"]), id: z.string().max(60), on: z.boolean() }), async ({ kind, id, on }) => {
  const u = await need();
  if (kind === "style") {
    if (!styleBySlug(id)) throw new Fail("That hairstyle does not exist.", 404);
    await q(on ? "insert into saved_styles (user_id,slug) values ($1,$2) on conflict do nothing" : "delete from saved_styles where user_id=$1 and slug=$2", [u.id, id]);
  } else if (kind === "product") await q(on ? "insert into wishlist (user_id,product_id) select $1,id from products where id=$2 on conflict do nothing" : "delete from wishlist where user_id=$1 and product_id=$2", [u.id, id]);
  else await q("update users set favourite_barber=(select id from barbers where id=$1) where id=$2", [on ? id : null, u.id]);
});
