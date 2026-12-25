import { BEARDS, COLOURS, styleBySlug, type BeardId } from "@/data/styles";
import { previewProvider } from "@/server/ai";
import { limited } from "@/server/auth";
import { Fail, failure, ip, reply, sameOrigin } from "@/server/http";
import { cleanImage } from "@/server/images";
export const maxDuration = 120;
export async function GET() { const p = previewProvider(); return reply({ available: !!p, provider: p?.name ?? null }); }
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const p = previewProvider();
    if (!p) throw new Fail("Photo previews are not connected on this site yet. Your photo was not sent anywhere.", 503);
    const f = await req.formData();
    if (f.get("consent") !== "yes") throw new Fail("Please agree to the photo terms first.");
    const s = styleBySlug(String(f.get("slug"))), c = COLOURS.find((x) => x.id === f.get("colour")), b = BEARDS[String(f.get("beard")) as BeardId], length = Number(f.get("length")) || 1;
    if (!s || !c || !b) throw new Fail("Choose a style and a colour first.");
    if (await limited(`ai:${ip(req)}`, 10, 60)) throw new Fail("That is ten previews this hour. Take a break and come back.", 429);
    const image = await cleanImage(f.get("image"), 1024);
    const prompt = `Change only the hair in this photo. Hairstyle: ${s.name}. ${s.ask} Hair colour: ${c.name}. Facial hair: ${b.name}. Length: ${length < 0.9 ? "shorter than usual" : length > 1.1 ? "longer than usual" : "standard"}. Keep the face, skin, expression, clothes, light and background exactly the same.`;
    try {
      const out = await p.generate({ image, prompt, style: s.slug, colour: c.id, beard: String(f.get("beard")), length });
      return reply({ image: `data:image/webp;base64,${(await cleanImage(new File([new Uint8Array(out)], "p"))).toString("base64")}`, provider: p.name });
    } catch (e) { console.error("Preview failed", e); throw new Fail("The preview service did not finish. Your photo was not kept. Try again in a minute.", 502); }
  } catch (e) { return failure(e); }
}
