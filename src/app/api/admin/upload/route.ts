import { failure, need, reply, sameOrigin } from "@/server/http";
import { cleanImage, storeImage } from "@/server/images";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const u = await need("admin");
    return reply({ url: `/api/files/${await storeImage(await cleanImage((await req.formData()).get("image")), u.id, true)}` });
  } catch (e) { return failure(e); }
}
