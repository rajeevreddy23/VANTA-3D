import { z } from "zod";
import { COLOURS, BEARDS, styleBySlug } from "@/data/styles";
import { q } from "@/server/db";
import { Fail, failure, need, post, reply, sameOrigin } from "@/server/http";
import { cleanImage, storeImage } from "@/server/images";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const u = await need(), f = await req.formData();
    const slug = String(f.get("slug")), colour = String(f.get("colour")), beard = String(f.get("beard")), length = Number(f.get("length"));
    if (!styleBySlug(slug) || !COLOURS.some((c) => c.id === colour) || !(beard in BEARDS) || !(length >= 0.3 && length <= 2)) throw new Fail("That look could not be saved.");
    const [{ n }] = await q<{ n: number }>("select count(*)::int n from previews where user_id=$1", [u.id]);
    if (n >= 24) throw new Fail("You have 24 saved previews. Delete one from your account first.", 409);
    const id = await storeImage(await cleanImage(f.get("image"), 1200), u.id, false);
    await q("insert into previews (user_id,slug,colour,beard,length,file_id) values ($1,$2,$3,$4,$5,$6)", [u.id, slug, colour, beard, length, id]);
    return reply({ ok: true });
  } catch (e) { return failure(e); }
}
/** Deleting a preview deletes its picture too. */
export const DELETE = post(z.object({ id: z.uuid() }), async ({ id }) => {
  const u = await need();
  const [p] = await q<{ file_id: string }>("delete from previews where id=$1 and user_id=$2 returning file_id", [id, u.id]);
  if (p?.file_id) await q("delete from files where id=$1 and user_id=$2", [p.file_id, u.id]);
});
