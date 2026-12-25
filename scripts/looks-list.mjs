import sharp from "sharp";
import * as THREE from "three";
import { STYLES } from "../src/data/styles.ts";

export const JOBS = [];
const add = (file, o) => JOBS.push({ file: `${file}.webp`, w: 720, h: 900, ...o });
// Which sample head wears which cut. Curly cuts sit on heads they suit.
const MODEL = { "burst-fade": "two", "curly-taper": "two", afro: "two", "short-curls": "two", "high-fade": "four", "curly-fringe": "four", "drop-fade": "four", "crew-cut": "three", "textured-crop": "three", "slick-back": "three", "taper-fade": "two" };
const COLOUR = { "messy-fringe": "chestnut", "shoulder-length": "chestnut", "wavy-flow": "blond", curtains: "chestnut", "french-crop": "chestnut", quiff: "espresso" };
for (const s of STYLES) {
  const big = s.slug === "afro";
  for (const [view, yaw] of [["front", 26], ["side", 86], ["back", 152]])
    add(`looks/${s.slug}-${view}`, { yaw, y: big ? 0.52 : 0.42, dist: big ? 6 : 5.3, light: view === "front" ? 48 : yaw - 24, head: { slug: s.slug, beard: s.beards[0], model: MODEL[s.slug], colour: COLOUR[s.slug] ?? (MODEL[s.slug] ? "black" : "espresso") } });
}
// The team. Same scan, reshaped; the site says these are studio renders.
add("barbers/marcus", { w: 900, h: 1125, yaw: -22, light: -60, y: 0.25, dist: 5.2, head: { slug: "skin-fade", beard: "full", model: "two", colour: "black" } });
add("barbers/elio", { w: 900, h: 1125, yaw: 20, light: 62, y: 0.25, dist: 5.2, head: { slug: "slick-back", beard: "short", model: "three", colour: "black" } });
add("barbers/theo", { w: 900, h: 1125, yaw: 34, light: 80, y: 0.25, dist: 5.2, head: { slug: "wavy-flow", beard: "stubble", model: "one", colour: "blond" } });
add("barbers/andre", { w: 900, h: 1125, yaw: -30, light: -78, y: 0.25, dist: 5.2, head: { slug: "curly-taper", beard: "goatee", model: "four", colour: "black" } });

const F = (r = 3) => ({ y: 0, r });
const still = (file, scene, o) => add(file, { w: 1000, h: 1250, bg: "#0b0b0c", light: 40, scene, ...o });
still("services/classic-haircut", [{ p: "scissors", at: [-0.12, 0.06, 0], rot: [-1.5708, 0, 0.5], open: 0.24 }, { p: "comb", at: [0.62, 0.05, 0.35], rot: [-1.5708, 0, 1.15] }], { pos: [0.4, 3.6, 2.7], look: [0.05, 0, 0.05], floor: F() });
add("services/skin-fade", { w: 1000, h: 1250, bg: "#0b0b0c", yaw: 118, light: 90, y: 0.42, dist: 3.1, head: { slug: "mid-fade", beard: "short", model: "two", colour: "black" } });
add("services/beard-styling", { w: 1000, h: 1250, bg: "#0b0b0c", yaw: 38, light: 70, y: -0.12, dist: 3.2, head: { slug: "side-part", beard: "full", colour: "chestnut" } });
add("services/haircut-beard", { w: 1000, h: 1250, bg: "#0b0b0c", yaw: -36, light: -66, y: 0.2, dist: 4.3, head: { slug: "pompadour", beard: "short", model: "three", colour: "black" } });
still("services/hair-wash", [{ p: "vessel", args: ["bottle", "#16181c"], label: ["Shampoo", "Daily, 300 ml"], at: [-0.45, 0, 0] }, { p: "vessel", args: ["pump", "#8f7d5c"], label: ["Conditioner", "Light, 300 ml"], at: [0.42, 0, -0.3], rot: [0, -0.4, 0] }], { pos: [0.3, 1.5, 4.6], look: [0, 0.75, 0], floor: F() });
still("services/hair-spa", [{ p: "vessel", args: ["dropper", "#2a1a0e"], label: ["Scalp oil", "Cedar, 50 ml"], at: [-0.42, 0, 0.1] }, { p: "vessel", args: ["jar", "#1a1a1c"], label: ["Scalp mask", "Clay, 200 ml"], at: [0.5, 0, -0.35] }, { p: "brush", at: [0.35, 0.2, 0.75], rot: [1.45, 0, 1.2], scale: 0.9 }], { pos: [0.2, 1.7, 4.1], look: [0.05, 0.4, 0], floor: F() });
add("services/hair-colouring", { w: 1000, h: 1250, bg: "#0b0b0c", yaw: 62, light: 40, y: 0.72, dist: 3.4, rise: 0.8, head: { slug: "quiff", beard: "stubble", colour: "copper" } });
still("services/premium-package", [{ p: "chair", at: [0, 0, 0], rot: [0, 0.6, 0], scale: 1.5 }], { pos: [0.5, 1.9, 5.6], look: [0, 1.0, 0], fov: 30, floor: F(3.4), shadow: 3 });
add("services/wedding-grooming", { w: 1000, h: 1250, bg: "#0b0b0c", yaw: 30, light: 58, y: 0.25, dist: 4.6, head: { slug: "side-part", beard: "stubble", model: "four", colour: "black" } });
still("services/kids-haircut", [{ p: "clippers", at: [-0.25, 0.2, 0], rot: [-1.5, 0, 0.55] }, { p: "comb", at: [0.7, 0.06, 0.1], rot: [-1.5708, 0, 1.3], scale: 0.9 }], { pos: [0.5, 3.4, 2.6], look: [0.05, 0, 0], floor: F() });

const PRODUCTS = [["matte-wax", "jar", "#1a1a1c", "Matte wax", "Firm hold, 85 g"], ["sculpting-clay", "jar", "#5b4a38", "Sculpting clay", "Strong hold, 85 g"], ["high-shine-pomade", "jar", "#2a0f10", "Pomade", "High shine, 85 g"], ["beard-oil", "dropper", "#2a1a0e", "Beard oil", "Cedar, 30 ml"], ["daily-shampoo", "bottle", "#16181c", "Shampoo", "Daily, 300 ml"], ["light-conditioner", "pump", "#8f7d5c", "Conditioner", "Light, 300 ml"], ["sea-salt-spray", "spray", "#2c3a44", "Salt spray", "Texture, 200 ml"], ["grooming-kit", "kit", "#1a1a1c", "The kit", "Three pieces"]];
const TALL = { jar: [0.36, 2.7], bottle: [0.76, 4.1], pump: [0.8, 4.3], dropper: [0.62, 3.6], spray: [0.76, 4.2], kit: [0.5, 5.0] };
for (const [id, form, color, name, sub] of PRODUCTS) {
  const [cy, d] = TALL[form], v = { p: "vessel", args: [form, color], label: [name, sub] };
  still(`products/${id}`, [{ ...v, rot: [0, 0.15, 0] }], { pos: [0.35, cy + d * 0.16, d], look: [0, cy, 0], floor: F(2.6), light: 52 });
  still(`products/${id}-detail`, [{ ...v, rot: [0, -0.5, 0] }], { pos: [-d * 0.42, cy + d * 0.42, d * 0.55], look: [0, cy * 1.05, 0], floor: F(2.2), light: -48 });
}
still("gallery/bench", [{ p: "clippers", at: [-0.95, 0.2, 0.1], rot: [-1.5, 0, 0.15] }, { p: "scissors", at: [0.1, 0.06, 0], rot: [-1.5708, 0, -0.25], open: 0.16 }, { p: "razor", at: [0.75, 0.08, 0.5], rot: [-1.5, 0, 0.9] }, { p: "brush", at: [1.15, 0.2, -0.5], rot: [-1.45, 0, -0.5], scale: 0.9 }], { w: 1400, h: 1000, pos: [0.3, 4.2, 2.6], look: [0.05, 0, 0], floor: F(4) });
still("gallery/pole", [{ p: "pole", at: [0, 1, 0] }], { pos: [0.6, 1.3, 4.6], look: [0, 1, 0], light: 60 });
still("gallery/chair-side", [{ p: "chair", rot: [0, 1.35, 0], scale: 1.5 }], { pos: [0, 1.4, 5.6], look: [0, 0.95, 0], fov: 30, floor: F(3.4), shadow: 3, light: 70 });
add("looks/before", { yaw: 26, y: 0.42, dist: 5.3, light: 48, head: { slug: "layered", beard: "full", colour: "espresso" } });
add("looks/after", { yaw: 26, y: 0.42, dist: 5.3, light: 48, head: { slug: "taper-fade", beard: "short", colour: "espresso" } });
add("gallery/after-fringe", { yaw: 26, y: 0.42, dist: 5.3, light: 48, head: { slug: "textured-crop", beard: "stubble", colour: "chestnut" } });
add("gallery/before-fringe", { yaw: 26, y: 0.42, dist: 5.3, light: 48, head: { slug: "messy-fringe", beard: "short", colour: "chestnut" } });
for (const [slug, beard, model, colour] of [["quiff", "stubble", "one", "espresso"], ["burst-fade", "short", "two", "black"], ["pompadour", "full", "three", "black"]])
  add(`gallery/turn-${slug}`, { w: 480, h: 600, bg: "#0b0b0c", frames: 24, y: 0.42, dist: 5.3, head: { slug, beard, model, colour } });

const esc = (s) => s.replace(/&/g, "&amp;");
const label = async ([a, b], loadTex) => loadTex(await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="420"><rect width="1600" height="420" fill="#d9cdb6"/><g font-family="Bahnschrift, Arial" fill="#141210" text-anchor="middle"><text x="800" y="165" font-size="112" letter-spacing="26">VANTA</text><rect x="650" y="205" width="300" height="3"/><text x="800" y="275" font-size="48">${esc(a)}</text><text x="800" y="336" font-size="32">${esc(b)}</text></g></svg>`)).png().toBuffer());
export async function compose(list, props, itemsOf, loadTex) {
  const out = [];
  for (const o of list) {
    const tag = o.label ? new THREE.Texture() : undefined, img = o.label ? await label(o.label, loadTex) : null;
    const g = o.args ? props[o.p](o.args[0], o.args[1], tag) : props[o.p]();
    if (o.open) props.openScissors(g, o.open);
    const h = new THREE.Group();
    g.scale.multiplyScalar(o.scale ?? 1); h.add(g);
    h.position.set(...(o.at ?? [0, 0, 0])); h.rotation.set(...(o.rot ?? [0, 0, 0]));
    out.push(...itemsOf(h, (t) => (t === tag ? img : null)));
  }
  return out;
}
