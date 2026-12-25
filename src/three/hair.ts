/**
 * VANTA hair engine.
 * Grows strands from the scalp of the head scan. Every style uses the same roots,
 * so any two cuts can be blended strand by strand on the GPU.
 */
import * as THREE from "three";

export const POINTS = 12;
export const TEX_W = POINTS * 85; // strands per row = 85
const PER_ROW = 85;
const CENTER = new THREE.Vector3(-0.08, 1.9, 0.15);

export type Zone = {
  len: number;
  dir: [number, number, number];
  lift: number;
  grav?: number;
  follow?: number;
  curl?: number;
  freq?: number;
  clump?: number;
  mess?: number;
};
export type Cut = {
  top: Zone;
  side: Zone;
  back?: Partial<Zone>;
  /** Height range over which the sides grow from skin to full length. */
  fade?: { lo: number; hi: number; drop?: number; burst?: boolean; min?: number };
  topLine?: number;
  topSoft?: number;
  part?: number;
  front?: { len: number; lift?: number };
  crownFlow?: number;
  split?: boolean;
  bun?: boolean;
  layers?: number;
  /** 1 is straight and shiny; curls scatter light, so they sit near 0.3. */
  gloss?: number;
  /** How strongly combed hair turns down once it passes the side or back of the head. */
  fall?: number;
};
export type BeardCut = { len: number; region: "full" | "goatee" | "moustache"; curl?: number; chin?: number; min?: number };

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Masks live in the scan's texture space (px in the 1024 map, y down). */
function polyline(points: [number, number][], x: number) {
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x0, y0] = points[i - 1];
    if (x <= x1) return mix(y0, y1, (x - x0) / (x1 - x0));
  }
  return points[points.length - 1][1];
}
/** The eyelids share texture space with the scalp, so texture position alone is not enough. */
export const onFace = (y: number, z: number) => z > 0.75 && y < 2.75;
export function scalpMask(u: number, v: number) {
  const x = Math.abs(u * 1024 - 512);
  const y = v * 1024;
  // Lower boundary of hair by distance from the middle of the face.
  const line = polyline([[0, 118], [70, 122], [110, 138], [140, 172], [160, 215], [172, 262], [180, 330], [186, 385], [215, 385], [222, 300], [250, 262], [290, 262], [325, 300], [345, 400], [360, 520], [420, 580], [512, 596]], x);
  const soft = x < 180 ? 15 : 24;
  const ear = Math.hypot((x - 262) / 66, (y - 372) / 104);
  if (ear < 1) return 0;
  return smooth(-soft, soft, line - y);
}
export function beardMask(u: number, v: number, region: BeardCut["region"]) {
  const x = Math.abs(u * 1024 - 512);
  const y = v * 1024;
  const lip = Math.hypot(x / 66, (y - 478) / 24);
  if (lip < 1) return 0;
  const moustache = smooth(8, -4, Math.abs(y - (438 + x * 0.22)) - 15) * smooth(76, 62, x);
  if (region === "moustache") return moustache;
  const chin = smooth(96, 78, x) * smooth(478, 505, y) * smooth(622, 598, y);
  const corner = smooth(20, 8, Math.abs(x - 74)) * smooth(440, 455, y) * smooth(540, 520, y);
  if (region === "goatee") return Math.max(moustache, chin, corner);
  const top = polyline([[0, 512], [58, 508], [80, 470], [120, 470], [150, 430], [172, 385], [200, 372]], x);
  const bottom = polyline([[0, 640], [90, 628], [140, 580], [180, 500], [200, 430]], x);
  const cheek = smooth(-8, 10, y - top) * smooth(-14, 8, bottom - y) * smooth(202, 190, x);
  return Math.max(moustache, cheek, corner);
}

export type Roots = {
  count: number;
  pos: Float32Array;
  nor: Float32Array;
  rnd: Float32Array;
  /** 0 at the very edge of the growing area, 1 well inside it. Edge hairs are finer and shorter. */
  edge: Float32Array;
  guide: Uint16Array;
  guides: number;
};
export type Skull = { radius: (dx: number, dy: number, dz: number) => number };

/** Skin radius from the skull centre by direction. Used to keep strands outside the head. */
export function buildSkull(geo: THREE.BufferGeometry): Skull {
  const W = 72, H = 40;
  const grid = new Float32Array(W * H);
  const p = geo.attributes.position;
  const idx = geo.index!;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < idx.count; i += 3) {
    a.fromBufferAttribute(p, idx.getX(i));
    b.fromBufferAttribute(p, idx.getX(i + 1));
    c.fromBufferAttribute(p, idx.getX(i + 2));
    const n = Math.min(14, 2 + Math.ceil(a.distanceTo(b) / 0.08));
    for (let s = 0; s <= n; s++)
      for (let t = 0; t <= n - s; t++) {
        q.copy(a).multiplyScalar(s / n).addScaledVector(b, t / n).addScaledVector(c, 1 - (s + t) / n).sub(CENTER);
        // Shoulders are handled separately; ears would push hair out too far.
        if (q.y < -3.1) continue;
        if (Math.abs(q.x) > 1.62 && q.y < 0.1 && q.y > -1.6 && Math.abs(q.z) < 1) continue;
        const r = q.length();
        const gx = Math.floor(((Math.atan2(q.x, q.z) + Math.PI) / (2 * Math.PI)) * W) % W;
        const gy = Math.min(H - 1, Math.floor((Math.acos(clamp(q.y / r, -1, 1)) / Math.PI) * H));
        const k = gy * W + gx;
        if (r > grid[k]) grid[k] = r;
      }
  }
  for (let pass = 0; pass < 6; pass++)
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        if (grid[y * W + x]) continue;
        let s = 0, n = 0;
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const v = grid[clamp(y + oy, 0, H - 1) * W + ((x + ox + W) % W)];
          if (v) { s += v; n++; }
        }
        if (n) grid[y * W + x] = s / n;
      }
  return {
    radius(dx, dy, dz) {
      const l = Math.hypot(dx, dy, dz) || 1;
      const fx = ((Math.atan2(dx, dz) + Math.PI) / (2 * Math.PI)) * W - 0.5;
      const fy = clamp((Math.acos(clamp(dy / l, -1, 1)) / Math.PI) * H - 0.5, 0, H - 1.001);
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const g = (x: number, y: number) => grid[y * W + ((x + W) % W)];
      return mix(mix(g(x0, y0), g(x0 + 1, y0), tx), mix(g(x0, y0 + 1), g(x0 + 1, y0 + 1), tx), ty);
    },
  };
}

/** Scatter roots evenly by area where the mask allows. */
export function scatter(geo: THREE.BufferGeometry, count: number, mask: (u: number, v: number) => number, seed: number, guides: number, reject?: (y: number, z: number) => boolean): Roots {
  const rand = rng(seed);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, idx = geo.index!;
  const tris: number[] = [], cum: number[] = [];
  let total = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (let i = 0; i < idx.count; i += 3) {
    const [i0, i1, i2] = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    const m = Math.max(mask(uv.getX(i0), uv.getY(i0)), mask(uv.getX(i1), uv.getY(i1)), mask(uv.getX(i2), uv.getY(i2)));
    if (m <= 0 || reject?.(p.getY(i0), p.getZ(i0))) continue;
    A.fromBufferAttribute(p, i0); B.fromBufferAttribute(p, i1); C.fromBufferAttribute(p, i2);
    total += B.sub(A).cross(C.sub(A)).length() / 2;
    tris.push(i0, i1, i2); cum.push(total);
  }
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), rnd = new Float32Array(count * 4), edge = new Float32Array(count);
  let k = 0;
  for (let guard = 0; k < count && guard < count * 12; guard++) {
    const r = rand() * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
    let s = rand(), t = rand();
    if (s + t > 1) { s = 1 - s; t = 1 - t; }
    const w = 1 - s - t;
    const [i0, i1, i2] = [tris[lo * 3], tris[lo * 3 + 1], tris[lo * 3 + 2]];
    const u = uv.getX(i0) * w + uv.getX(i1) * s + uv.getX(i2) * t;
    const v = uv.getY(i0) * w + uv.getY(i1) * s + uv.getY(i2) * t;
    const grows = mask(u, v);
    if (rand() > grows) continue;
    edge[k] = grows;
    let nl = 0;
    const nn = [0, 0, 0];
    for (let c = 0; c < 3; c++) {
      pos[k * 3 + c] = p.getComponent(i0, c) * w + p.getComponent(i1, c) * s + p.getComponent(i2, c) * t;
      nn[c] = n.getComponent(i0, c) * w + n.getComponent(i1, c) * s + n.getComponent(i2, c) * t;
      nl += nn[c] * nn[c];
    }
    nl = Math.sqrt(nl) || 1;
    for (let c = 0; c < 3; c++) nor[k * 3 + c] = nn[c] / nl;
    for (let c = 0; c < 4; c++) rnd[k * 4 + c] = rand();
    k++;
  }
  const g = Math.min(guides, k);
  const guide = new Uint16Array(k);
  for (let i = 0; i < k; i++) {
    let best = 1e9, bi = 0;
    for (let j = 0; j < g; j++) {
      const dx = pos[i * 3] - pos[j * 3], dy = pos[i * 3 + 1] - pos[j * 3 + 1], dz = pos[i * 3 + 2] - pos[j * 3 + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d < best) { best = d; bi = j; }
    }
    guide[i] = bi;
  }
  return { count: k, pos, nor, rnd, edge, guide, guides: g };
}

/** How long the hair is at a point of the scalp, and how much it belongs to the top. */
export function lengthAt(cut: Cut, x: number, y: number, z: number) {
  const px = x - CENTER.x;
  const back = smooth(0.2, -1.4, z);
  const line = (cut.topLine ?? 2.75) - back * 0.12;
  const soft = cut.topSoft ?? 0.3;
  const top = smooth(line - soft, line + soft, y);
  const backLen = cut.back?.len ?? cut.side.len;
  let len = mix(mix(cut.side.len, backLen, back), cut.top.len, Math.pow(top, 1.35)), blend = 1;
  if (cut.front) len = mix(len, cut.front.len, smooth(0.5, 1.7, z) * top);
  if (cut.fade) {
    const f = cut.fade;
    let t: number;
    if (f.burst) {
      const d = Math.hypot(y - 1.2, z + 0.15);
      t = Math.max(smooth(0.85, 1.75, d) * smooth(-1.9, -0.9, -Math.abs(px) * 0.9), smooth(2.2, 2.8, y));
      if (z < -0.9) t = Math.max(t, smooth(-0.9, -1.5, z) * smooth(-0.1, 1.1, y));
    } else t = smooth(f.lo, f.hi, y + (f.drop ?? 0) * smooth(0.3, -1.5, z));
    len = mix(f.min ?? 0.012, len, t * t);
    blend = t;
  }
  return { len, top, back, blend };
}
/** How dark the scalp looks under the hair, so a fade runs out as stubble and then skin with no edge. */
export function scalpShade(cut: Cut, x: number, y: number, z: number) {
  const { len, blend } = lengthAt(cut, x, y, z);
  const cover = Math.min(1, Math.sqrt(Math.max(0, len) / 0.1));
  return (0.1 + 0.85 * cover) * mix(cut.fade?.min === 0 ? 0 : cut.fade ? 0.12 + (cut.fade.min ?? 0) * 12 : 1, 1, smooth(0, 0.72, blend));
}

export function growHair(roots: Roots, skull: Skull, cut: Cut, lengthScale = 1): Float32Array {
  const rows = Math.ceil(roots.count / PER_ROW);
  const out = new Float32Array(TEX_W * rows * 4);
  const d = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const u = new THREE.Vector3(), w = new THREE.Vector3();
  const tie = new THREE.Vector3(-0.08, 3.35, -1.75);
  const lerpZone = (k: "lift" | "grav" | "follow" | "curl" | "freq" | "clump" | "mess", def: number, top: number, back: number) =>
    mix(mix(cut.side[k] ?? def, cut.back?.[k] ?? cut.side[k] ?? def, back), cut.top[k] ?? def, top);

  for (let i = 0; i < roots.count; i++) {
    const g = roots.guide[i];
    const r0 = roots.rnd[i * 4], r1 = roots.rnd[i * 4 + 1], r2 = roots.rnd[i * 4 + 2], r3 = roots.rnd[i * 4 + 3];
    const gr = roots.rnd[g * 4 + 2], gr3 = roots.rnd[g * 4 + 3];
    p.set(roots.pos[i * 3], roots.pos[i * 3 + 1], roots.pos[i * 3 + 2]);
    n.set(roots.nor[i * 3], roots.nor[i * 3 + 1], roots.nor[i * 3 + 2]);
    const L = lengthAt(cut, p.x, p.y, p.z);
    const { top, back } = L;
    const layer = cut.layers ? 1 - cut.layers * r3 : 1;
    let len = L.len * (0.8 + 0.28 * r0) * layer * mix(0.45, 1, smooth(0, 0.8, roots.edge[i]));
    // Combed across from a part: hair on the far side starts closer to its end.
    if (cut.part !== undefined && !cut.split && top > 0) len *= mix(1, 0.42, smooth(0.1, 1.25, (p.x - CENTER.x) * Math.sign(p.x < cut.part ? -1 : cut.top.dir[0])) * top);
    // Only hair long enough to be scissor-cut reacts to the length control.
    len *= mix(1, lengthScale, smooth(0.08, 0.3, L.len));
    let lift = lerpZone("lift", 0.3, top, back);
    if (cut.front?.lift !== undefined) lift = mix(lift, cut.front.lift, smooth(0.6, 1.6, p.z) * top);
    const grav = lerpZone("grav", 0.1, top, back);
    const follow = lerpZone("follow", 0.35, top, back);
    const curl = lerpZone("curl", 0, top, back) * Math.min(1, L.len / 0.25);
    const freq = lerpZone("freq", 6, top, back);
    const clump = lerpZone("clump", 0.35, top, back);
    const mess = lerpZone("mess", 0.12, top, back);

    const gx = roots.pos[g * 3], gy = roots.pos[g * 3 + 1], gz = roots.pos[g * 3 + 2];
    const flow = (at: THREE.Vector3, target: THREE.Vector3) => {
      const sx = at.x - CENTER.x;
      const td = cut.top.dir, sd = cut.side.dir;
      let ax = td[0];
      if (cut.split) ax = Math.abs(td[0]) * Math.sign(p.x - (cut.part ?? CENTER.x) || 1);
      else if (cut.part !== undefined && p.x < cut.part) ax = -Math.abs(td[0]);
      let ty = td[1], tz = td[2];
      if (cut.crownFlow) {
        // Natural growth: spreads out from the crown whorl.
        const cx = at.x + 0.18, cz = at.z + 0.95;
        const cl = Math.hypot(cx, cz) || 1;
        ax = mix(ax, cx / cl, cut.crownFlow); tz = mix(tz, cz / cl, cut.crownFlow); ty = mix(ty, -0.2, cut.crownFlow);
      }
      // Hair combed across or back follows the skull round, then hangs. Without this it flies straight off the head.
      const past = smooth(0.45, 1.35, sx * Math.sign(ax)) * Math.abs(ax) + (tz < 0 ? smooth(0.1, -1.35, at.z) * -tz : 0);
      ty -= past * (cut.fall ?? 1.3);
      const bd = cut.back?.dir ?? sd;
      target.set(
        mix(mix(sd[0], bd[0], back) * Math.sign(sx || 1), ax, top),
        mix(mix(sd[1], bd[1], back), ty, top),
        mix(mix(sd[2], bd[2], back), tz, top),
      );
    };
    flow(p, t);
    // Clumps lean together, single hairs stray.
    t.x += (gr - 0.5) * mess * 2.4 + (r1 - 0.5) * mess;
    t.y += (gr3 - 0.5) * mess * 1.6;
    t.z += (roots.rnd[g * 4] - 0.5) * mess * 2.4 + (r2 - 0.5) * mess;
    t.addScaledVector(n, -t.dot(n)).normalize();
    d.copy(t).multiplyScalar(1 - lift).addScaledVector(n, lift + 0.06).normalize();
    const row = Math.floor(i / PER_ROW), col = (i % PER_ROW) * POINTS;
    const base = (row * TEX_W + col) * 4;
    const seg = len / (POINTS - 1);
    const depth = 0.015 + r3 * Math.min(0.16, len * 0.13);
    const sparse = L.blend < 1 && r2 > smooth(0, 0.5, L.blend);
    const hide = len < 0.006 || sparse ? 0 : mix(0.4, 1, smooth(0.02, 0.09, len)) * mix(0.35, 1, smooth(0, 0.75, roots.edge[i]));
    u.set(-d.z, 0.15, d.x).normalize();
    w.copy(d).cross(u).normalize();
    const phase = gr * 6.283 + (r1 - 0.5) * 1.1;
    const isBun = cut.bun && top > 0.15 + r2 * 0.2;

    for (let k = 0; k < POINTS; k++) {
      const s = k / (POINTS - 1);
      if (isBun) {
        const S = 0.62;
        if (s <= S) {
          const e = s / S;
          q.set(roots.pos[i * 3], roots.pos[i * 3 + 1], roots.pos[i * 3 + 2]).sub(CENTER);
          t.copy(tie).sub(CENTER);
          q.normalize().lerp(t.normalize(), e).normalize();
          const rad = skull.radius(q.x, q.y, q.z) + 0.02 + Math.sin(e * 3.14) * (0.05 + depth * 0.5) + e * 0.1;
          p.copy(q).multiplyScalar(rad).add(CENTER);
        } else {
          const e = (s - S) / (1 - S);
          const ang = r0 * 6.283 + e * 4.4, tilt = (r1 - 0.5) * 2.4;
          const R = 0.4 + r2 * 0.1;
          p.set(Math.cos(ang) * R * Math.cos(tilt), Math.sin(tilt) * R * 0.92, Math.sin(ang) * R * Math.cos(tilt));
          p.applyAxisAngle(u.set(1, 0, 0), -0.9);
          p.add(t.set(-0.08, 3.62, -2.02));
        }
      } else if (k > 0) {
        flow(p, t);
        q.copy(p).sub(CENTER).normalize();
        t.addScaledVector(q, -t.dot(q) * 0.8).normalize();
        d.lerp(t, follow * (0.3 + 0.7 * s));
        d.y -= grav * (0.35 + s);
        d.normalize();
        p.addScaledVector(d, seg);
        // Collide with the head.
        q.copy(p).sub(CENTER);
        const l = q.length();
        const min = skull.radius(q.x, q.y, q.z) + 0.012 + depth * Math.min(1, s * 2.2);
        if (q.y > -2.9 && l < min) p.copy(q).multiplyScalar(min / l).add(CENTER);
        // Rest on the shoulders.
        if (p.y < -1.3) {
          const rr = Math.hypot(p.x - CENTER.x, p.z + 0.3);
          const floor = -1.35 - Math.max(0, rr - 1.2) * 0.42;
          if (p.y < floor) p.y = floor + depth * 0.4;
        }
      }
      const o = base + k * 4;
      const c = curl * Math.min(1, s * 3) * (isBun ? 0 : 1);
      const a = phase + s * freq * (len > 0 ? 1 : 0);
      out[o] = p.x + (Math.cos(a) * u.x + Math.sin(a) * w.x) * c;
      out[o + 1] = p.y + (Math.cos(a) * u.y + Math.sin(a) * w.y) * c;
      out[o + 2] = p.z + (Math.cos(a) * u.z + Math.sin(a) * w.z) * c;
      out[o + 3] = hide * (1 - 0.75 * s * s * s);
    }
    // Pull strands toward their clump guide, which was grown earlier.
    if (g < i && !isBun && clump > 0) {
      const gb = (Math.floor(g / PER_ROW) * TEX_W + (g % PER_ROW) * POINTS) * 4;
      const near = 1 - smooth(0.12, 0.5, Math.hypot(roots.pos[i * 3] - gx, roots.pos[i * 3 + 1] - gy, roots.pos[i * 3 + 2] - gz));
      if (out[gb + 3] > 0)
        for (let k = 1; k < POINTS; k++) {
          const s = k / (POINTS - 1);
          const m = clump * near * s * (0.55 + 0.45 * r2);
          for (let c = 0; c < 3; c++) out[base + k * 4 + c] = mix(out[base + k * 4 + c], out[gb + k * 4 + c], m);
        }
    }
  }
  return out;
}

export function growBeard(roots: Roots, skull: Skull, uvOf: (i: number) => number, cut: BeardCut | null): Float32Array {
  if (!cut) return growHair(roots, skull, { top: { len: 0, dir: [0, -1, 0], lift: 0 }, side: { len: 0, dir: [0, -1, 0], lift: 0 } });
  const z: Zone = { len: cut.len, dir: [0.04, -1, 0.2], lift: 0.24, grav: 0.2, follow: 0.45, curl: cut.curl ?? 0.012, freq: 5, clump: 0.4, mess: 0.22 };
  const out = growHair(roots, skull, { top: z, side: z });
  // Trim by region and grow the chin longer.
  for (let i = 0; i < roots.count; i++) {
    const keep = uvOf(i);
    const base = (Math.floor(i / PER_ROW) * TEX_W + (i % PER_ROW) * POINTS) * 4;
    const y = roots.pos[i * 3 + 1];
    const grow = (1 + (cut.chin ?? 0) * smooth(-0.1, -0.9, y)) * mix(0.55, 1, smooth(0.5, -0.2, y));
    for (let k = 0; k < POINTS; k++) {
      const o = base + k * 4;
      for (let c = 0; c < 3; c++) out[o + c] = out[base + c] + (out[o + c] - out[base + c]) * grow * (keep > 0 ? 1 : 0.01);
      out[o + 3] *= keep;
    }
  }
  return out;
}

export function strandTexture(data: Float32Array): THREE.DataTexture {
  const half = new Uint16Array(data.length);
  for (let i = 0; i < data.length; i++) half[i] = THREE.DataUtils.toHalfFloat(data[i]);
  const tex = new THREE.DataTexture(half, TEX_W, data.length / 4 / TEX_W, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.needsUpdate = true;
  return tex;
}

/** One ribbon, drawn once per strand. */
export function strandGeometry(count: number): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const pos: number[] = [], index: number[] = [];
  for (let k = 0; k < POINTS; k++) pos.push(-1, k, 0, 1, k, 0);
  for (let k = 0; k < POINTS - 1; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.instanceCount = count;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), 6);
  return g;
}

const fetchGLSL = /* glsl */ `
  uniform highp sampler2D uA; uniform highp sampler2D uB; uniform float uMix; uniform float uWidth; uniform float uTime;
  vec4 pt(int k){
    int row = gl_InstanceID / ${PER_ROW}; int col = (gl_InstanceID - row*${PER_ROW})*${POINTS} + k;
    float h = fract(sin(float(gl_InstanceID)*12.9898)*43758.5453);
    float m = smoothstep(0.0, 1.0, clamp(uMix*1.6 - h*0.6, 0.0, 1.0));
    vec4 a = texelFetch(uA, ivec2(col,row), 0), b = texelFetch(uB, ivec2(col,row), 0);
    vec4 r = mix(a,b,m);
    float s = float(k)/${(POINTS - 1).toFixed(1)};
    float burst = sin(m*3.14159);
    r.xyz += normalize(r.xyz - vec3(-0.08,1.9,0.15)) * burst * s * 0.22;
    r.x += sin(uTime*0.9 + r.y*1.7 + h*2.0) * 0.006 * s * s;
    return r;
  }
`;

export function hairMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uA: { value: null }, uB: { value: null }, uMix: { value: 1 }, uWidth: { value: 0.011 }, uTime: { value: 0 },
      uColor: { value: new THREE.Color("#1b120c") }, uTip: { value: new THREE.Color("#3a2618") },
      uKey: { value: new THREE.Vector3(0.6, 0.5, 0.7) }, uKeyColor: { value: new THREE.Color("#ffe9cf") },
      uRim: { value: new THREE.Vector3(-0.7, 0.35, -0.6) }, uRimColor: { value: new THREE.Color("#cfd8e6") },
      uPixel: { value: 0.001 }, uGloss: { value: 1 },
    },
    vertexShader: /* glsl */ `
      ${fetchGLSL}
      uniform float uPixel;
      varying vec3 vT; varying vec3 vP; varying float vS; varying float vH; varying float vAcross; varying vec3 vN;
      void main(){
        int k = int(position.y + 0.5);
        vec4 c = pt(k);
        vec3 a = pt(max(k-1,0)).xyz, b = pt(min(k+1,${POINTS - 1})).xyz;
        vec3 T = b - a; T = length(T) > 1e-6 ? normalize(T) : vec3(0.,-1.,0.);
        vec3 wp = (modelMatrix * vec4(c.xyz,1.)).xyz;
        vec3 wT = normalize(mat3(modelMatrix) * T);
        vec3 V = normalize(cameraPosition - wp);
        vec3 side = cross(wT, V); side = length(side) > 1e-4 ? normalize(side) : vec3(1.,0.,0.);
        float dist = distance(cameraPosition, wp);
        float scale = length(modelMatrix[0].xyz);
        float w = max(uWidth * scale, dist * uPixel * 0.75) * c.w;
        wp += side * position.x * w;
        vT = wT; vP = wp; vS = position.y / ${(POINTS - 1).toFixed(1)}; vAcross = position.x;
        vH = fract(sin(float(gl_InstanceID)*78.233)*43758.5453);
        vec3 centre = (modelMatrix * vec4(-0.08,1.9,0.15,1.)).xyz;
        vN = normalize(wp - centre);
        gl_Position = projectionMatrix * viewMatrix * vec4(wp,1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform vec3 uTip; uniform vec3 uKey; uniform vec3 uKeyColor; uniform vec3 uRim; uniform vec3 uRimColor; uniform float uGloss;
      varying vec3 vT; varying vec3 vP; varying float vS; varying float vH; varying float vAcross; varying vec3 vN;
      float spec(vec3 T, vec3 V, vec3 L, float shift, float e){
        vec3 t = normalize(T + vN*shift); vec3 H = normalize(L+V);
        float d = dot(t,H); float s = sqrt(max(0., 1.-d*d));
        return smoothstep(-1.,0.,d) * pow(s,e);
      }
      void main(){
        vec3 V = normalize(cameraPosition - vP); vec3 T = normalize(vT);
        vec3 base = mix(uColor, uTip, vS*0.75 + (vH-0.5)*0.35);
        base *= 0.78 + vH*0.5;
        float occ = mix(0.42, 1., smoothstep(0., 0.5, vS));
        float body = 1. - 0.35*abs(vAcross);
        vec3 K = normalize(uKey), R = normalize(uRim);
        float wrapK = smoothstep(-0.35, 0.9, dot(vN,K)), wrapR = smoothstep(-0.2, 0.9, dot(vN,R));
        float dK = sqrt(max(0., 1.-pow(dot(T,K),2.))), dR = sqrt(max(0., 1.-pow(dot(T,R),2.)));
        float j = (vH-0.5)*0.22;
        vec3 col = base * (0.2 + 0.1*vN.y);
        col += base * uKeyColor * dK * wrapK * 1.9;
        col += base * uRimColor * dR * wrapR * 1.5;
        col += uGloss * uKeyColor * wrapK * (spec(T,V,K,-0.12+j,140.)*0.07 + spec(T,V,K,0.16+j,26.)*0.42*(base*2.2+0.012));
        col += uGloss * uRimColor * wrapR * (spec(T,V,R,-0.08+j,70.)*0.1 + spec(T,V,R,0.14+j,18.)*0.6*(base*2.+0.015));
        gl_FragColor = vec4(col * occ * body, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** Same strands seen from the light, so the fringe shades the forehead. */
export function hairDepthMaterial(src: THREE.ShaderMaterial) {
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    for (const k of ["uA", "uB", "uMix", "uWidth", "uTime"]) s.uniforms[k] = src.uniforms[k];
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\n" + fetchGLSL)
      .replace("#include <begin_vertex>", `int kk = int(position.y+0.5); vec4 cc = pt(kk); vec3 transformed = cc.xyz + vec3(position.x*uWidth*cc.w, 0., 0.);`);
  };
  return m;
}
