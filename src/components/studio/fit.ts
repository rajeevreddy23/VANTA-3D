export type Point = { x: number; y: number };
export type Marks = { left: Point; right: Point; chin: Point };
export type Nudge = { turn: number; nod: number; size: number };
export const START: Marks = { left: { x: 0.41, y: 0.44 }, right: { x: 0.59, y: 0.44 }, chin: { x: 0.5, y: 0.68 } };
/** Distances on the head scan, in the units the overlay draws in. */
const EYES = 0.516, EYE_TO_CHIN = 0.933;
/** Marks are fractions of the photo. Left and right mean as seen in the picture. */
export function fitFrom(m: Marks, w: number, h: number, n: Nudge) {
  const [l, r] = m.left.x <= m.right.x ? [m.left, m.right] : [m.right, m.left];
  const mid = { x: (l.x + r.x) / 2, y: (l.y + r.y) / 2 };
  const eyes = Math.hypot((r.x - l.x) * w, (r.y - l.y) * h), drop = Math.hypot((m.chin.x - mid.x) * w, (m.chin.y - mid.y) * h);
  return { x: mid.x - 0.5, y: mid.y - 0.5, tilt: (Math.atan2((r.y - l.y) * h, (r.x - l.x) * w) * 180) / Math.PI, turn: n.turn, nod: n.nod, size: ((eyes / EYES + drop / EYE_TO_CHIN) / h) * n.size };
}
export type Photo = { url: string; w: number; h: number };
/** Shrinks and straightens the photo in the browser. Nothing is uploaded here. */
export async function openPhoto(file: File): Promise<Photo> {
  if (!file.type.startsWith("image/")) throw new Error("That is not a photo. Use a JPG, PNG or WebP.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That photo is over 25 MB. Choose a smaller one.");
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("Your browser could not open that photo. Try a JPG or PNG."); });
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return { url: URL.createObjectURL(await toBlob(c, "image/jpeg")), w: c.width, h: c.height };
}
export const toBlob = (c: HTMLCanvasElement, type = "image/webp") => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("The picture could not be made."))), type, 0.92));
export const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("A picture did not load.")); i.src = src; });
export function download(blob: Blob, name: string) {
  const a = document.createElement("a"), url = URL.createObjectURL(blob);
  a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}
