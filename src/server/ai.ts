import "server-only";
/**
 * Photo previews. The site only knows this interface, so the provider can change without touching a page.
 * The built-in one speaks a small contract any service or proxy can implement:
 *   POST AI_PREVIEW_URL, Authorization: Bearer AI_PREVIEW_KEY
 *   { image: base64 webp, prompt, style, colour, beard, length }  ->  { image: base64 }
 * Photos are held in memory for the request only. We never write them to disk or to the database.
 */
export type PreviewInput = { image: Buffer; prompt: string; style: string; colour: string; beard: string; length: number };
export interface PreviewProvider { name: string; generate(input: PreviewInput): Promise<Buffer> }

export function previewProvider(): PreviewProvider | null {
  const url = process.env.AI_PREVIEW_URL, key = process.env.AI_PREVIEW_KEY;
  if (!url || !key) return null;
  return {
    name: process.env.AI_PREVIEW_NAME || new URL(url).host,
    async generate({ image, ...rest }) {
      const r = await fetch(url, { method: "POST", signal: AbortSignal.timeout(90_000), headers: { authorization: `Bearer ${key}`, "content-type": "application/json" }, body: JSON.stringify({ image: image.toString("base64"), ...rest }) });
      if (!r.ok) throw new Error(`Preview provider answered ${r.status}`);
      const { image: out } = (await r.json()) as { image?: string };
      if (!out) throw new Error("Preview provider sent no image");
      return Buffer.from(out, "base64");
    },
  };
}
