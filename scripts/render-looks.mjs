// Renders every still on the site. Usage: node scripts/render-looks.mjs [filter] [--draft]
import fs from "node:fs";
import os from "node:os";
import { Worker, isMainThread, workerData } from "node:worker_threads";
import * as THREE from "three";
import sharp from "sharp";
import { modelById } from "../src/data/models.ts";
import { BEARDS, COLOURS, STYLES } from "../src/data/styles.ts";
import { JOBS } from "./looks-list.mjs";

const args = process.argv.slice(2), draft = args.includes("--draft"), filter = args.find((a) => !a.startsWith("--"));
if (isMainThread && !process.env.SOLO) {
  const jobs = JOBS.filter((j) => !filter || new RegExp(filter).test(j.file));
  for (const j of jobs) fs.mkdirSync(`public/${j.file}`.replace(/\/[^/]+$/, ""), { recursive: true });
  const groups = [...new Set(jobs.map((j) => j.head?.slug ?? j.file))];
  const n = Math.max(1, Math.min(4, os.cpus().length - 1, groups.length)), t = Date.now();
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: { jobs: jobs.filter((j) => groups.indexOf(j.head?.slug ?? j.file) % n === i), draft } }).on("error", no).on("exit", ok))));
  console.log(`${jobs.length} images in ${((Date.now() - t) / 1000).toFixed(0)}s`);
} else {
  const work = workerData ?? { jobs: JOBS.filter((j) => new RegExp(filter).test(j.file)), draft };
  const { loadHead, loadTex, render, itemsOf, save } = await import("./soft-render.mjs");
  const { beardMask, buildSkull, growBeard, growHair, lengthAt, onFace, scalpMask, scatter } = await import("../src/three/hair.ts");
  const props = await import("../src/three/props.ts");
  const { capeOf } = await import("../src/three/cape.ts");
  const { compose } = await import("./looks-list.mjs");
  let H = null;
  const head = async () => {
    if (H) return H;
    const geo = loadHead(), skull = buildSkull(geo);
    const [map, normalMap] = await Promise.all([loadTex("public/models/head/Map-COL.jpg"), loadTex("public/models/head/Infinite-Level_02_Tangent_SmoothUV.jpg", false)]);
    return (H = { geo, skull, map, normalMap, cape: capeOf(geo), roots: scatter(geo, 46000, (u, v) => scalpMask(u, 1 - v), 7, 900, onFace), beard: scatter(geo, 12000, (u, v) => beardMask(u, 1 - v, "full"), 21, 260) });
  };
  const memo = new Map();
  const once = (k, fn) => { if (!memo.has(k)) { if (memo.size > 8) memo.delete(memo.keys().next().value); memo.set(k, fn()); } return memo.get(k); };
  const linear = (c) => new THREE.Color(c).toArray();
  for (const j of work.jobs) {
    const SSAA = work.draft ? 1.5 : 2, W = Math.round(j.w * SSAA), Hh = Math.round(j.h * SSAA);
    const items = [];
    if (j.head) {
      const h = await head(), model = modelById(j.head.model), M = new THREE.Matrix4().compose(new THREE.Vector3(0.03, -0.55, 0), new THREE.Quaternion(), new THREE.Vector3(...model.shape.map((v) => v * 0.42)));
      const st = STYLES.find((s) => s.slug === j.head.slug), c = COLOURS.find((x) => x.id === (j.head.colour ?? "espresso")), root = linear(c.root), tip = linear(c.tip), p = h.geo.attributes.position, uv = h.geo.attributes.uv;
      const shade = new Float32Array(p.count);
      if (st) for (let i = 0; i < p.count; i++) { const m = onFace(p.getY(i), p.getZ(i)) ? 0 : scalpMask(uv.getX(i), 1 - uv.getY(i)); if (m > 0) { const { len } = lengthAt(st.cut, p.getX(i), p.getY(i), p.getZ(i)); shade[i] = m * (0.1 + 0.85 * Math.sqrt(Math.min(1, len / 0.1)) * (len > 0.013 ? 1 : 0.3)); } }
      items.push({ geo: h.geo, matrix: M, mat: { color: model.tone, metal: 0, rough: model.tone[0] < 0.7 ? 0.46 : 0.55, skin: true, map: h.map, normalMap: h.normalMap, flip: false, shade, hair: root } });
      items.push({ geo: h.cape, matrix: M, mat: { color: [0.004, 0.004, 0.005], metal: 0, rough: 0.5 } });
      if (st) items.push({ strands: once("h" + st.slug, () => growHair(h.roots, h.skull, st.cut)), count: h.roots.count, matrix: M, root, tip, width: 0.0036 });
      const b = BEARDS[j.head.beard ?? "stubble"].cut;
      if (b) items.push({ strands: once("b" + (j.head.beard ?? "stubble"), () => {
        const keep = new Float32Array(h.beard.count).fill(1);
        if (b.region !== "full") { const cand = []; for (let i = 0; i < p.count; i++) if (p.getY(i) < 1.9 && p.getY(i) > -1.4 && p.getZ(i) > -0.8) cand.push(i); for (let i = 0; i < h.beard.count; i++) { let bd = 1e9, bi = 0; for (const q of cand) { const d = (p.getX(q) - h.beard.pos[i * 3]) ** 2 + (p.getY(q) - h.beard.pos[i * 3 + 1]) ** 2 + (p.getZ(q) - h.beard.pos[i * 3 + 2]) ** 2; if (d < bd) { bd = d; bi = q; } } keep[i] = beardMask(uv.getX(bi), 1 - uv.getY(bi), b.region) > 0.35 ? 1 : 0; } }
        return growBeard(h.beard, h.skull, (i) => keep[i], b);
      }), count: h.beard.count, matrix: M, root, tip, width: 0.0026 });
    }
    if (j.scene) items.push(...(await compose(j.scene, props, itemsOf, loadTex)));
    const shot = (yawDeg, lightDeg) => {
      const a = (lightDeg * Math.PI) / 180, y = (yawDeg * Math.PI) / 180, d = j.dist ?? 4.4, look = j.look ?? [0, j.y ?? 0.3, 0];
      return render({ W, H: Hh, items, exposure: j.exposure ?? 1, floor: j.floor, cam: { pos: j.pos ?? [Math.sin(y) * d, look[1] + (j.rise ?? 0.12), Math.cos(y) * d], look, fov: j.fov ?? 32, shadow: j.shadow },
        key: { dir: [Math.sin(a), 0.62, Math.cos(a)], color: [3.4, 3.05, 2.6].map((v) => v * (j.head ? 1.25 : 1)) }, rim: { dir: [-Math.sin(a) * 0.9 - 0.2, 0.45, -Math.abs(Math.cos(a)) - 0.2], color: [2.0, 2.2, 2.5] } });
    };
    if (j.frames) {
      // A silent turntable, saved as an animated WebP.
      const pages = [];
      for (let f = 0; f < j.frames; f++) { const yaw = (f / j.frames) * 360; pages.push(await sharp(shot(yaw, yaw + 32), { raw: { width: W, height: Hh, channels: 4 } }).resize(j.w, j.h).flatten({ background: j.bg }).removeAlpha().raw().toBuffer()); }
      await sharp(Buffer.concat(pages), { raw: { width: j.w, height: j.h * j.frames, channels: 3, pageHeight: j.h } }).webp({ quality: 62, loop: 0, delay: Array(j.frames).fill(130) }).toFile(`public/${j.file}`);
      continue;
    }
    const px = shot(j.yaw ?? 28, j.light ?? 38);
    await save(px, W, Hh, SSAA, `public/${j.file}`, j.bg);
  }
}
