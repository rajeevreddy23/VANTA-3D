/**
 * VANTA procedural hair engine.
 *
 * Every cut is grown on the same fixed set of scalp roots with the same number of
 * points per strand, so any cut can morph into any other by interpolating points.
 * Units: the head scan is about 4.7 units from chin to crown, so 1 cm is about 0.2.
 */
export type V3 = [number, number, number];

export interface HairShape {
  /** Strand length on the sides, above the fade. */
  side: number;
  /** Strand length at the bottom edge of the sides. */
  bottom: number;
  /** Heights between which the sides go from `bottom` to `side`. */
  fade: [number, number];
  fadeLine?: "level" | "drop" | "burst" | "taper";
  /** Height where the top section takes over from the sides, and how abruptly. */
  ridge: number;
  blend: number;
  topFront: number;
  topBack: number;
  /** Direction hair leaves the scalp, and where it ends up. x is mirrored away from `part`. */
  d0: V3;
  d1: V3;
  bend?: number;
  /** x position of the parting; hair on either side falls away from it. */
  part?: number;
  /** Direction at the back of the top section, if it differs from the front. */
  back0?: V3;
  back1?: V3;
  sideDir?: V3;
  gravity?: number;
  curl?: number;
  curlTurns?: number;
  clump?: number;
  messy?: number;
  volume?: number;
  afro?: boolean;
  bun?: boolean;
  /** Extra length at the nape, for mullets. */
  nape?: number;
}

export interface BeardShape { region: "none" | "full" | "goatee" | "moustache"; length: number; taper?: number }

export const SEG = 10;
export const PTS = SEG + 1;
export const CENTER: V3 = [-0.08, 2.2, 0];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a || 1e-6)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function table(rows: [number, number][]) {
  return (x: number) => {
    if (x <= rows[0][0]) return rows[0][1];
    for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) return mix(rows[i - 1][1], rows[i][1], (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]));
    return rows[rows.length - 1][1];
  };
}

/** Lowest height that grows scalp hair, by angle from the face (0) round to the nape (180). */
export const hairline = table([[0, 3.2], [14, 3.22], [28, 3.2], [40, 2.92], [50, 2.6], [58, 2.4], [63, 1.95], [67, 1.5], [78, 1.42], [82, 2.02], [96, 2.14], [106, 1.95], [114, 1.45], [124, 0.95], [140, 0.6], [180, 0.5]]);
/** Upper edge of the beard, by angle. */
const cheek = table([[0, 0.74], [8, 0.78], [16, 0.7], [24, 0.5], [34, 0.42], [48, 0.62], [60, 1.0], [70, 1.46], [79, 1.5]]);
const jawUnder = table([[0, -0.95], [30, -0.85], [55, -0.45], [70, 0.05], [79, 0.55]]);

export const angleOf = (x: number, z: number) => Math.abs(Math.atan2(x - CENTER[0], z)) * 57.29578;

export function scalpMask(x: number, y: number, z: number) {
  const a = angleOf(x, z);
  const soft = a < 60 ? 0.12 : 0.07;
  let m = smooth(-soft * 0.4, soft, y - hairline(a));
  // Keep hair off the ears themselves, which stand out from the skull.
  if (a > 76 && a < 118 && y < 2.12 && Math.abs(x - CENTER[0]) > 1.5) m = 0;
  return m;
}

export function beardMask(x: number, y: number, z: number, region: BeardShape["region"]) {
  if (region === "none" || z < -0.2) return 0;
  const a = angleOf(x, z), dx = Math.abs(x - CENTER[0]);
  if (a > 79) return 0;
  let m = smooth(-0.02, 0.12, cheek(a) - y) * smooth(-0.02, 0.22, y - jawUnder(a));
  // Lips stay clear.
  const lip = (dx / 0.6) ** 2 + ((y - 0.32) / 0.19) ** 2;
  m *= smooth(0.85, 1.3, lip);
  if (region === "goatee") m *= 1 - smooth(0.62, 0.78, dx);
  if (region === "moustache") m *= smooth(0.3, 0.42, y) * (1 - smooth(0.66, 0.78, dx));
  return m;
}

export interface HeadMesh { pos: Float32Array; nor: Float32Array; idx: ArrayLike<number> }

const AZ = 144, EL = 72;
/** Distance from the skull centre to the skin for any direction, used to stop hair passing through the head. */
export class RadialMap {
  grid = new Float32Array(AZ * EL);
  constructor(h: HeadMesh) {
    const { pos, idx } = h, g = this.grid;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) {
        const u = i / 4, v = j / 4, w = 1 - u - v;
        const x = pos[a] * u + pos[b] * v + pos[c] * w - CENTER[0], y = pos[a + 1] * u + pos[b + 1] * v + pos[c + 1] * w - CENTER[1], z = pos[a + 2] * u + pos[b + 2] * v + pos[c + 2] * w - CENTER[2];
        const r = Math.hypot(x, y, z), k = this.cell(x, y, z, r);
        if (r > g[k]) g[k] = r;
      }
    }
    for (let pass = 0; pass < 12; pass++) { // fill empty cells from neighbours
      const s = g.slice();
      for (let e = 0; e < EL; e++) for (let a = 0; a < AZ; a++) {
        if (s[e * AZ + a]) continue;
        let n = 0, sum = 0;
        for (const [de, da] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const ee = e + de; if (ee < 0 || ee >= EL) continue; const v = s[ee * AZ + ((a + da + AZ) % AZ)]; if (v) { n++; sum += v; } }
        if (n) g[e * AZ + a] = sum / n;
      }
    }
    const s = g.slice();
    for (let e = 1; e < EL - 1; e++) for (let a = 0; a < AZ; a++) { let q = 0; for (let de = -1; de < 2; de++) for (let da = -1; da < 2; da++) q += s[(e + de) * AZ + ((a + da + AZ) % AZ)]; g[e * AZ + a] = q / 9; }
  }
  private cell(x: number, y: number, z: number, r: number) {
    const a = Math.min(AZ - 1, Math.floor((Math.atan2(x, z) / 6.2831853 + 0.5) * AZ));
    const e = Math.min(EL - 1, Math.floor((Math.asin(clamp(y / (r || 1), -1, 1)) / Math.PI + 0.5) * EL));
    return e * AZ + a;
  }
  at(x: number, y: number, z: number, r: number) {
    const fa = (Math.atan2(x, z) / 6.2831853 + 0.5) * AZ - 0.5, fe = clamp((Math.asin(clamp(y / (r || 1), -1, 1)) / Math.PI + 0.5) * EL - 0.5, 0, EL - 1.001);
    const a0 = Math.floor(fa), e0 = Math.floor(fe), u = fa - a0, v = fe - e0, A = (a0 + AZ) % AZ, B = (a0 + 1 + AZ) % AZ, g = this.grid;
    return mix(mix(g[e0 * AZ + A], g[e0 * AZ + B], u), mix(g[(e0 + 1) * AZ + A], g[(e0 + 1) * AZ + B], u), v);
  }
}

export interface Roots { n: number; pos: Float32Array; nor: Float32Array; rnd: Float32Array; guide: Int32Array }

export function sampleRoots(h: HeadMesh, n: number, kind: "scalp" | "beard", seed = 7): Roots {
  const { pos, nor, idx } = h, R = rng(seed), tris: number[] = [], cum: number[] = [];
  let total = 0;
  const maskAt = (x: number, y: number, z: number) => kind === "scalp" ? scalpMask(x, y, z) : beardMask(x, y, z, "full");
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    if (Math.max(maskAt(pos[a], pos[a + 1], pos[a + 2]), maskAt(pos[b], pos[b + 1], pos[b + 2]), maskAt(pos[c], pos[c + 1], pos[c + 2])) <= 0) continue;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    total += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    tris.push(a, b, c); cum.push(total);
  }
  const out: Roots = { n, pos: new Float32Array(n * 3), nor: new Float32Array(n * 3), rnd: new Float32Array(n * 4), guide: new Int32Array(n) };
  for (let i = 0, guard = 0; i < n && guard < n * 60; guard++) {
    const q = R() * total; let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < q) lo = m + 1; else hi = m; }
    let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v;
    const a = tris[lo * 3], b = tris[lo * 3 + 1], c = tris[lo * 3 + 2];
    const p = [0, 1, 2].map((k) => pos[a + k] * u + pos[b + k] * v + pos[c + k] * w), m = [0, 1, 2].map((k) => nor[a + k] * u + nor[b + k] * v + nor[c + k] * w);
    if (R() > maskAt(p[0], p[1], p[2])) continue;
    const l = Math.hypot(m[0], m[1], m[2]) || 1;
    for (let k = 0; k < 3; k++) { out.pos[i * 3 + k] = p[k]; out.nor[i * 3 + k] = m[k] / l; }
    for (let k = 0; k < 4; k++) out.rnd[i * 4 + k] = R();
    i++;
  }
  // Every strand belongs to the nearest guide, so hair gathers into locks.
  const K = Math.max(60, Math.round(n / 26));
  for (let i = 0; i < n; i++) {
    let best = 0, bd = 1e9; const x = out.pos[i * 3], y = out.pos[i * 3 + 1], z = out.pos[i * 3 + 2];
    for (let g = 0; g < K; g++) { const d = (out.pos[g * 3] - x) ** 2 + (out.pos[g * 3 + 1] - y) ** 2 + (out.pos[g * 3 + 2] - z) ** 2; if (d < bd) { bd = d; best = g; } }
    out.guide[i] = best;
  }
  return out;
}

const EAR_Y = 1.45, EAR_Z = -0.2;
export function strandLength(s: HairShape, x: number, y: number, z: number, lengthScale = 1) {
  const a = angleOf(x, z);
  let yy = y;
  if (s.fadeLine === "drop") yy += smooth(85, 165, a) * 0.75;
  if (s.fadeLine === "burst") yy = a > 125 ? Math.max(y, mix(y, 3.4, smooth(118, 140, a))) : EAR_Y + Math.hypot(y - EAR_Y, (z - EAR_Z) * 0.95);
  if (s.fadeLine === "taper") yy = a > 60 && a < 82 ? y + 0.35 : a > 125 ? y + 1.15 : y + 0.55;
  const side = mix(s.bottom, s.side, smooth(s.fade[0], s.fade[1], yy));
  const top = smooth(s.ridge - s.blend, s.ridge + s.blend, y + (a < 55 ? 0.35 * smooth(60, 35, a) : 0));
  let len = mix(side, mix(s.topBack, s.topFront, smooth(-1.1, 1.3, z)) * (0.82 + 0.18 * lengthScale), top);
  if (s.nape) len = Math.max(len, s.nape * smooth(118, 150, a) * smooth(3.4, 2.4, y));
  return len * mix(1, lengthScale, smooth(0.08, 0.5, len));
}

/** How much hair covers the skin at a point: drives the shadow of stubble and fades on the scalp. */
export const scalpDensity = (s: HairShape, x: number, y: number, z: number) => scalpMask(x, y, z) * (0.95 * smooth(0.0, 0.16, strandLength(s, x, y, z)));
export const beardDensity = (b: BeardShape, x: number, y: number, z: number) => beardMask(x, y, z, b.region) * smooth(0, 0.14, b.length) * 0.85;

const norm = (v: number[]) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; v[0] /= l; v[1] /= l; v[2] /= l; return v; };

/** Writes n * PTS points as (x, y, z, height above skin). */
export function growHair(roots: Roots, map: RadialMap, s: HairShape, lengthScale = 1): Float32Array {
  const { n, pos, nor, rnd, guide } = roots, out = new Float32Array(n * PTS * 4);
  const messy = s.messy ?? 0.12, curl = s.curl ?? 0, turns = s.curlTurns ?? 3, grav = s.gravity ?? 0.1, clump = s.clump ?? 0.45, bend = s.bend ?? 1, vol = s.volume ?? 0.1;
  const tie: V3 = [CENTER[0], 3.45, -1.72], bunC: V3 = [CENTER[0], 3.62, -2.02];
  for (let i = 0; i < n; i++) {
    const rx = pos[i * 3], ry = pos[i * 3 + 1], rz = pos[i * 3 + 2], nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
    const r0 = rnd[i * 4], r1 = rnd[i * 4 + 1], r2 = rnd[i * 4 + 2], r3 = rnd[i * 4 + 3];
    const a = angleOf(rx, rz), g = guide[i], gr = rnd[g * 4], gr1 = rnd[g * 4 + 1];
    const len = strandLength(s, rx, ry, rz, lengthScale) * (0.84 + 0.3 * r0);
    const top = smooth(s.ridge - s.blend, s.ridge + s.blend, ry + (a < 55 ? 0.35 : 0));
    const o = i * PTS * 4;
    if (s.bun && len > 0.6) {
      // Combed along the skull to the tie, then wound round the bun.
      const cx = rx - CENTER[0], cy = ry - CENTER[1], cz = rz, tx = tie[0] - CENTER[0], ty = tie[1] - CENTER[1], tz = tie[2];
      const A = norm([cx, cy, cz]), B = norm([tx, ty, tz]);
      const ph = r1 * 6.283, tilt = (r2 - 0.5) * 2.6, rad = 0.4 * (0.72 + 0.28 * r3);
      for (let k = 0; k < PTS; k++) {
        const t = k / SEG; let p: number[];
        if (k <= 5) {
          const q = t / 0.5, d = norm([mix(A[0], B[0], q), mix(A[1], B[1], q), mix(A[2], B[2], q)]);
          const r = map.at(d[0], d[1], d[2], 1) + 0.02 + 0.09 * Math.sin(q * 3.1416) * (0.4 + r3) + q * 0.05 * r2;
          p = [CENTER[0] + d[0] * r, CENTER[1] + d[1] * r, d[2] * r];
        } else {
          const w = ph + (t - 0.5) * 5.2, cw = Math.cos(w) * rad, sw = Math.sin(w) * rad;
          p = [bunC[0] + cw, bunC[1] + sw * Math.cos(tilt), bunC[2] + sw * Math.sin(tilt)];
        }
        out[o + k * 4] = p[0]; out[o + k * 4 + 1] = p[1]; out[o + k * 4 + 2] = p[2]; out[o + k * 4 + 3] = k > 5 ? 0.12 + rad * 0.6 : 0.03 + 0.1 * r3;
      }
      continue;
    }
    const sx = s.part === undefined ? 1 : rx >= s.part ? 1 : -1;
    const backness = smooth(0.2, -1.0, rz), b0 = s.back0 ?? s.d0, b1 = s.back1 ?? s.d1;
    const sd = s.sideDir ?? [0, -1, -0.25];
    const v0 = [0, 0, 0], v1 = [0, 0, 0], jx = (gr - 0.5) * messy * 2.2 + (r1 - 0.5) * messy, jy = (gr1 - 0.5) * messy * 1.4, jz = (rnd[g * 4 + 2] - 0.5) * messy * 2 + (r2 - 0.5) * messy;
    const outX = Math.sign(rx - CENTER[0]) || 1;
    for (let k = 0; k < 3; k++) {
      const m = k === 0 && s.part !== undefined ? sx : 1;
      const t0 = mix(s.d0[k], b0[k], backness) * m, t1 = mix(s.d1[k], b1[k], backness) * m;
      const s0 = sd[k] * (k === 0 ? outX : 1) + nor[i * 3 + k] * 0.45;
      v0[k] = mix(s0, t0 + nor[i * 3 + k] * 0.35, top); v1[k] = mix(sd[k] * (k === 0 ? outX : 1), t1, top);
    }
    if (s.afro) { v0[0] = v1[0] = nx * 0.6 + (rx - CENTER[0]) * 0.35; v0[1] = v1[1] = ny * 0.6 + (ry - 2.5) * 0.35 + 0.15; v0[2] = v1[2] = nz * 0.6 + rz * 0.35; }
    norm(v0); norm(v1);
    v0[0] += jx * 0.6; v0[1] += jy; v0[2] += jz * 0.6; v1[0] += jx; v1[1] += jy; v1[2] += jz;
    const short = smooth(0.35, 0.05, len); // clipped hair stands away from the scalp
    for (let k = 0; k < 3; k++) v0[k] = mix(v0[k], nor[i * 3 + k] * 0.9 + (k === 1 ? -0.35 : 0), short);
    let px = rx, py = ry, pz = rz; const ds = len / SEG;
    const layer = 0.015 + vol * (0.25 + 0.75 * r3) * smooth(0.15, 0.9, len);
    // Curls: a helix per lock, slightly offset per strand.
    const phase = gr * 6.283 + r1 * 0.9, amp = curl * smooth(0.12, 0.7, len) * (0.75 + 0.5 * gr1);
    out[o] = rx; out[o + 1] = ry; out[o + 2] = rz; out[o + 3] = 0;
    for (let k = 1; k < PTS; k++) {
      const t = k / SEG, q = Math.pow(t, bend);
      let dx = mix(v0[0], v1[0], q), dy = mix(v0[1], v1[1], q) - grav * t * len, dz = mix(v0[2], v1[2], q);
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      px += dx * ds; py += dy * ds; pz += dz * ds;
      const cx = px - CENTER[0], cy = py - CENTER[1], r = Math.hypot(cx, cy, pz), lim = map.at(cx, cy, pz, r) + layer * Math.min(1, t * 2.5);
      if (r < lim) { const f = lim / r; px = CENTER[0] + cx * f; py = CENTER[1] + cy * f; pz *= f; }
      let ox = 0, oy = 0, oz = 0;
      if (amp > 0) {
        const an = phase + t * turns * 6.283, ramp = amp * smooth(0, 0.3, t);
        let ux = dy, uy = -dx; const ul = Math.hypot(ux, uy); if (ul < 0.05) { ux = 1; uy = 0; } else { ux /= ul; uy /= ul; }
        const wx = -dz * uy, wy = dz * ux, wz = dx * uy - dy * ux, c = Math.cos(an) * ramp, sn = Math.sin(an) * ramp;
        ox = ux * c + wx * sn; oy = uy * c + wy * sn; oz = wz * sn;
      }
      const e = o + k * 4; out[e] = px + ox; out[e + 1] = py + oy; out[e + 2] = pz + oz; out[e + 3] = Math.max(0, Math.hypot(cx, cy, pz) - lim + layer);
    }
    if (g !== i && clump > 0) {
      const G = g * PTS * 4, gx = (rx - out[G]) , gy = (ry - out[G + 1]), gz = (rz - out[G + 2]);
      const same = s.part === undefined || (out[G] >= s.part) === (rx >= s.part);
      const gl = strandLength(s, out[G], out[G + 1], out[G + 2], lengthScale);
      const c = same ? clump * smooth(0.12, 0.5, Math.min(len, gl)) * (1 - Math.min(1, Math.abs(len - gl) / Math.max(len, gl, 0.01))) : 0;
      for (let k = 1; k < PTS; k++) { const t = k / SEG, w = c * smooth(0, 0.85, t), e = o + k * 4, f = G + k * 4, sp = mix(1, 0.3, t); out[e] = mix(out[e], out[f] + gx * sp, w); out[e + 1] = mix(out[e + 1], out[f + 1] + gy * sp, w); out[e + 2] = mix(out[e + 2], out[f + 2] + gz * sp, w); }
    }
    for (let k = 1; k < PTS; k++) { // nothing may end up inside the head
      const e = o + k * 4, cx = out[e] - CENTER[0], cy = out[e + 1] - CENTER[1], cz = out[e + 2], r = Math.hypot(cx, cy, cz), sk = map.at(cx, cy, cz, r);
      const lim = sk + 0.012; if (r < lim) { const f = lim / r; out[e] = CENTER[0] + cx * f; out[e + 1] = CENTER[1] + cy * f; out[e + 2] = cz * f; }
      out[e + 3] = Math.max(0, r - sk);
    }
  }
  return out;
}

export function growBeard(roots: Roots, map: RadialMap, b: BeardShape): Float32Array {
  const { n, pos, nor, rnd, guide } = roots, out = new Float32Array(n * PTS * 4);
  for (let i = 0; i < n; i++) {
    const rx = pos[i * 3], ry = pos[i * 3 + 1], rz = pos[i * 3 + 2], a = angleOf(rx, rz), m = beardMask(rx, ry, rz, b.region);
    const chin = 1 + 0.75 * smooth(45, 5, a) * smooth(0.25, -0.35, ry);
    const lip = ry > 0.4 && a < 26 ? 0.62 : 1;
    const len = m < 0.12 ? 0 : b.length * Math.sqrt(m) * chin * lip * (0.75 + 0.45 * rnd[i * 4]) * mix(1, 0.3, smooth(0.6, 1.45, ry) * (b.taper ?? 1));
    let px = rx, py = ry, pz = rz; const o = i * PTS * 4, ds = len / SEG, g = guide[i];
    const side = lip < 1 ? Math.sign(rx - CENTER[0]) * 0.9 : (rx - CENTER[0]) * -0.05;
    const d = norm([nor[i * 3] * 0.55 + side + (rnd[g * 4] - 0.5) * 0.35, nor[i * 3 + 1] * 0.4 - 0.75, nor[i * 3 + 2] * 0.55 + 0.05 + (rnd[g * 4 + 1] - 0.5) * 0.25]);
    out[o] = rx; out[o + 1] = ry; out[o + 2] = rz;
    for (let k = 1; k < PTS; k++) {
      px += d[0] * ds; py += d[1] * ds; pz += d[2] * ds;
      d[1] -= 0.05; norm(d);
      const cx = px - CENTER[0], cy = py - CENTER[1], r = Math.hypot(cx, cy, pz), sk = map.at(cx, cy, pz, r);
      const e = o + k * 4; out[e] = px; out[e + 1] = py; out[e + 2] = pz; out[e + 3] = Math.max(0, len * (k / SEG) * 0.6, r - sk > 0.6 ? 0 : r - sk);
    }
  }
  return out;
}
