import { currentUser } from "@/server/auth";
import { q } from "@/server/db";
export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("Not found", { status: 404 });
  const [f] = await q<{ mime: string; data: Uint8Array; is_public: boolean; user_id: string }>("select mime,data,is_public,user_id from files where id=$1", [id]);
  if (!f || (!f.is_public && (await currentUser())?.id !== f.user_id)) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.data), { headers: { "content-type": f.mime, "x-content-type-options": "nosniff", "cache-control": f.is_public ? "public, max-age=31536000, immutable" : "private, no-store" } });
}
