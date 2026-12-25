import "server-only";
import sharp from "sharp";
import { Fail } from "./http";
import { q } from "./db";

const MAX = 8 * 1024 * 1024;
/** Decodes and re-encodes, which rejects anything that is not a picture and drops location data. */
export async function cleanImage(file: FormDataEntryValue | null, size = 1600) {
  if (!(file instanceof File) || !file.size) throw new Fail("Choose a photo first.");
  if (file.size > MAX) throw new Fail("That photo is over 8 MB. Choose a smaller one.");
  try {
    return await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 5e7 }).rotate().resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  } catch { throw new Fail("That file could not be read as a photo. Use a JPG, PNG or WebP."); }
}
export async function storeImage(data: Buffer, userId: string, isPublic: boolean) {
  const [f] = await q<{ id: string }>("insert into files (user_id,mime,data,is_public) values ($1,'image/webp',$2,$3) returning id", [userId, data, isPublic]);
  return f.id;
}
