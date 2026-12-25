// Contact sheet for checking renders: node scripts/sheet.mjs out.jpg cols file...
import sharp from "sharp";
const [out, cols, ...f] = process.argv.slice(2), n = +cols, w = 420, h = 525;
const b = await Promise.all(f.map((x) => sharp(x).resize(w, h, { fit: "contain", background: "#151517" }).flatten({ background: "#151517" }).png().toBuffer()));
await sharp({ create: { width: w * n, height: h * Math.ceil(f.length / n), channels: 3, background: "#000" } }).composite(b.map((input, i) => ({ input, left: (i % n) * w, top: Math.floor(i / n) * h }))).jpeg().toFile(out);
