// A small CPU renderer for still images: textured skin, standard materials, hair strands and shadows.
import fs from "node:fs";
import sharp from "sharp";
import * as THREE from "three";

export function loadHead() {
  const b = fs.readFileSync("public/models/head/LeePerrySmith.glb");
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const pr = j.meshes[0].primitives[0];
  const read = (k) => {
    const a = j.accessors[k], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const T = { 5126: [Float32Array, 4, "readFloatLE"], 5123: [Uint16Array, 2, "readUInt16LE"], 5125: [Uint32Array, 4, "readUInt32LE"] }[a.componentType];
    const out = new T[0](a.count * n), off = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || n * T[1];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) out[i * n + c] = bin[T[2]](off + i * st + c * T[1]);
    return new THREE.BufferAttribute(out, n);
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", read(pr.attributes.POSITION)); g.setAttribute("normal", read(pr.attributes.NORMAL)); g.setAttribute("uv", read(pr.attributes.TEXCOORD_0)); g.setIndex(read(pr.indices));
  return g;
}
const lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export async function loadTex(src, srgb = true) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, d: Float32Array.from(data, (v) => (srgb ? lin[v] : v / 255)) };
}
function tex(t, u, v, o) {
  const x = (((u % 1) + 1) % 1) * (t.w - 1), y = Math.min(1, Math.max(0, v)) * (t.h - 1);
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, x1 = Math.min(t.w - 1, x0 + 1), y1 = Math.min(t.h - 1, y0 + 1);
  for (let c = 0; c < 3; c++) {
    const a = t.d[(y0 * t.w + x0) * 3 + c], b = t.d[(y0 * t.w + x1) * 3 + c], e = t.d[(y1 * t.w + x0) * 3 + c], f = t.d[(y1 * t.w + x1) * 3 + c];
    o[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (e * (1 - fx) + f * fx) * fy;
  }
  return o;
}
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** cam {pos,look,fov}, lights {key,rim} directions, items: {geo,matrix,mat} | {strands,count,...} */
export function render({ W, H, cam, key, rim, items, exposure = 1, boxes, floor }) {
  const col = new Float32Array(W * H * 4), zb = new Float32Array(W * H).fill(1e9);
  const P = new THREE.Vector3(...cam.pos), L = new THREE.Vector3(...cam.look);
  const f = L.clone().sub(P).normalize(), r = f.clone().cross(new THREE.Vector3(0, 1, 0)).normalize(), u = r.clone().cross(f);
  const S = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
  const proj = (x, y, z, o) => { const dx = x - P.x, dy = y - P.y, dz = z - P.z, d = dx * f.x + dy * f.y + dz * f.z; o[2] = d; o[0] = W / 2 + ((dx * r.x + dy * r.y + dz * r.z) / d) * S; o[1] = H / 2 - ((dx * u.x + dy * u.y + dz * u.z) / d) * S; return o; };
  const K = norm(key.dir), R = norm(rim.dir), kc = key.color, rc = rim.color;
  const softboxes = boxes ?? [{ d: norm([0.7, 0.55, 0.6]), s: 0.35, c: [3.2, 2.9, 2.5] }, { d: norm([-0.85, 0.35, -0.3]), s: 0.3, c: [2.0, 2.2, 2.6] }, { d: norm([0, 1, 0.1]), s: 0.35, c: [1.2, 1.2, 1.2] }, { d: norm([-0.5, 0.1, 0.9]), s: 0.16, c: [1.5, 1.45, 1.3] }];
  const env = (x, y, z, rough, o) => {
    o[0] = o[1] = o[2] = 0.035 + 0.05 * Math.max(0, y);
    for (const b of softboxes) { const d = x * b.d[0] + y * b.d[1] + z * b.d[2], w = b.s + rough * 0.75, a = ss(Math.cos(Math.min(3, w + 0.12 + rough * 0.5)), Math.cos(w * 0.75), d) / (1 + rough * 2.2); for (let c = 0; c < 3; c++) o[c] += b.c[c] * a; }
    return o;
  };
  // Shadow map from the key light.
  const SM = 1400, sz = new Float32Array(SM * SM).fill(1e9), span = cam.shadow ?? 2.4, SC = SM / (span * 2);
  const Kv = new THREE.Vector3(...K), sr = new THREE.Vector3(0, 1, 0).cross(Kv).normalize(), su = Kv.clone().cross(sr), ctr = L;
  const sproj = (x, y, z, o) => { x -= ctr.x; y -= ctr.y; z -= ctr.z; o[0] = SM / 2 + (x * sr.x + y * sr.y + z * sr.z) * SC; o[1] = SM / 2 + (x * su.x + y * su.y + z * su.z) * SC; o[2] = -(x * Kv.x + y * Kv.y + z * Kv.z); return o; };
  const tri = (a, b, c, w, h, cb) => {
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)), x1 = Math.min(w - 1, Math.floor(Math.max(a[0], b[0], c[0]) + 0.5)), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)), y1 = Math.min(h - 1, Math.floor(Math.max(a[1], b[1], c[1]) + 0.5));
    const ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(ar) < 1e-9) return;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const w0 = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / ar, w1 = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / ar, w2 = 1 - w0 - w1;
      if (w0 >= -1e-6 && w1 >= -1e-6 && w2 >= -1e-6) cb(x, y, w0, w1, w2);
    }
  };
  const meshes = [];
  for (const it of items) {
    if (!it.geo) continue;
    const g = it.geo, p = g.attributes.position, n = g.attributes.normal, N = p.count, wp = new Float32Array(N * 3), wn = new Float32Array(N * 3);
    const m = it.matrix ?? new THREE.Matrix4(), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
    for (let i = 0; i < N; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); wp.set([v.x, v.y, v.z], i * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); wn.set([v.x, v.y, v.z], i * 3); }
    const idx = g.index ? g.index.array : Uint32Array.from({ length: N }, (_, i) => i);
    meshes.push({ it, wp, wn, idx, N });
    if (it.noShadow) continue;
    const sp = new Float32Array(N * 3), o = [0, 0, 0];
    for (let i = 0; i < N; i++) { sproj(wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2], o); sp.set(o, i * 3); }
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
      tri(sp.subarray(a, a + 3), sp.subarray(b, b + 3), sp.subarray(c, c + 3), SM, SM, (x, y, w0, w1, w2) => { const z = w0 * sp[a + 2] + w1 * sp[b + 2] + w2 * sp[c + 2], k = y * SM + x; if (z < sz[k]) sz[k] = z; });
    }
  }
  const strands = items.filter((i) => i.strands);
  const line = (a, b, hw, w, h, cb) => {
    // Screen-space ribbon between two projected points.
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))), steep = Math.abs(dy) > Math.abs(dx), rad = Math.max(0, Math.round(hw - 0.5));
    for (let i = 0; i < n; i++) { const t = i / n, z = a[2] + (b[2] - a[2]) * t, x = Math.round(a[0] + dx * t), y = Math.round(a[1] + dy * t); for (let q = -rad; q <= rad; q++) { const X = steep ? x + q : x, Y = steep ? y : y + q; if (X >= 0 && Y >= 0 && X < w && Y < h) cb(X, Y, z, t, rad ? q / rad : 0); } }
  };
  const PT = 12;
  for (const s of strands) {
    const o = [0, 0, 0], q = [0, 0, 0], M = s.matrix.elements, D = s.strands;
    s.world = new Float32Array(s.count * PT * 4);
    for (let i = 0; i < s.count * PT; i++) { const x = D[i * 4], y = D[i * 4 + 1], z = D[i * 4 + 2]; s.world[i * 4] = M[0] * x + M[4] * y + M[8] * z + M[12]; s.world[i * 4 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; s.world[i * 4 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; s.world[i * 4 + 3] = D[i * 4 + 3]; }
    const w = s.world;
    for (let i = 0; i < s.count; i++) for (let k = 0; k < PT - 1; k++) { const e = (i * PT + k) * 4; if (w[e + 3] <= 0) break; sproj(w[e], w[e + 1], w[e + 2], o); sproj(w[e + 4], w[e + 5], w[e + 6], q); line(o, q, 0.5, SM, SM, (x, y, z) => { const j = y * SM + x; if (z < sz[j]) sz[j] = z; }); }
  }
  const so = [0, 0, 0];
  const lit = (x, y, z, bias, softK) => { sproj(x, y, z, so); let s = 0, n = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = (so[0] + i * 2.6) | 0, Y = (so[1] + j * 2.6) | 0; n++; if (X < 0 || Y < 0 || X >= SM || Y >= SM) { s++; continue; } const d = so[2] - bias - sz[Y * SM + X]; s += d <= 0 ? 1 : softK ? Math.exp(-d * softK) : 0; } return s / n; };
  const put = (k, z, a) => { zb[k] = z; col[k * 4] = a[0]; col[k * 4 + 1] = a[1]; col[k * 4 + 2] = a[2]; col[k * 4 + 3] = 1; };

  const e = [0, 0, 0], t3 = [0, 0, 0], out = [0, 0, 0], nmp = [0, 0, 0];
  for (const { it, wp, wn, idx, N } of meshes) {
    const sp = new Float32Array(N * 3), o = [0, 0, 0], uv = it.geo.attributes.uv, m = it.mat;
    for (let i = 0; i < N; i++) { proj(wp[i * 3], wp[i * 3 + 1], wp[i * 3 + 2], o); sp.set(o, i * 3); }
    for (let i = 0; i < idx.length; i += 3) {
      const ia = idx[i], ib = idx[i + 1], ic = idx[i + 2], a = ia * 3, b = ib * 3, c = ic * 3;
      if (sp[a + 2] < 0.05 || sp[b + 2] < 0.05 || sp[c + 2] < 0.05) continue;
      let tan, bit;
      if (m.normalMap) {
        const du1 = uv.getX(ib) - uv.getX(ia), dv1 = uv.getY(ib) - uv.getY(ia), du2 = uv.getX(ic) - uv.getX(ia), dv2 = uv.getY(ic) - uv.getY(ia), dt = du1 * dv2 - du2 * dv1 || 1e-9;
        const E = (k) => wp[b + k] - wp[a + k], F = (k) => wp[c + k] - wp[a + k];
        tan = norm([0, 1, 2].map((k) => (E(k) * dv2 - F(k) * dv1) / dt)); bit = norm([0, 1, 2].map((k) => (F(k) * du1 - E(k) * du2) / dt));
      }
      tri(sp.subarray(a, a + 3), sp.subarray(b, b + 3), sp.subarray(c, c + 3), W, H, (x, y, w0, w1, w2) => {
        const iz = w0 / sp[a + 2] + w1 / sp[b + 2] + w2 / sp[c + 2], z = 1 / iz, k = y * W + x;
        if (z >= zb[k]) return;
        const p0 = (w0 / sp[a + 2]) * z, p1 = (w1 / sp[b + 2]) * z, p2 = 1 - p0 - p1;
        const X = wp[a] * p0 + wp[b] * p1 + wp[c] * p2, Y = wp[a + 1] * p0 + wp[b + 1] * p1 + wp[c + 1] * p2, Z = wp[a + 2] * p0 + wp[b + 2] * p1 + wp[c + 2] * p2;
        let nx = wn[a] * p0 + wn[b] * p1 + wn[c] * p2, ny = wn[a + 1] * p0 + wn[b + 1] * p1 + wn[c + 1] * p2, nz = wn[a + 2] * p0 + wn[b + 2] * p1 + wn[c + 2] * p2;
        let U = 0, V = 0;
        if (uv) { U = uv.getX(ia) * p0 + uv.getX(ib) * p1 + uv.getX(ic) * p2; V = uv.getY(ia) * p0 + uv.getY(ib) * p1 + uv.getY(ic) * p2; }
        if (tan) { tex(m.normalMap, U, m.flip ? 1 - V : V, nmp); const q = 0.8, ax = (nmp[0] * 2 - 1) * q, ay = (nmp[1] * 2 - 1) * q * (m.flip ? 1 : -1), az = nmp[2] * 2 - 1; nx = nx * az + tan[0] * ax + bit[0] * ay; ny = ny * az + tan[1] * ax + bit[1] * ay; nz = nz * az + tan[2] * ax + bit[2] * ay; }
        let l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        let vx = P.x - X, vy = P.y - Y, vz = P.z - Z; l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l;
        let nv = nx * vx + ny * vy + nz * vz;
        if (nv < 0) { nx = -nx; ny = -ny; nz = -nz; nv = -nv; }
        let cr = m.color[0], cg = m.color[1], cb = m.color[2], rough = m.rough;
        if (m.map) { tex(m.map, U, m.flip ? 1 - V : 1 - V, t3); cr *= t3[0]; cg *= t3[1]; cb *= t3[2]; }
        if (m.shade) { const h = Math.sin(Math.floor(U * 620) * 127.1 + Math.floor(V * 620) * 311.7) * 43758.5453, st = Math.min(0.96, (m.shade[ia] * p0 + m.shade[ib] * p1 + m.shade[ic] * p2) * (0.72 + 0.5 * (h - Math.floor(h)))); cr += (m.hair[0] * 0.8 + 0.012 - cr) * st; cg += (m.hair[1] * 0.8 + 0.012 - cg) * st; cb += (m.hair[2] * 0.8 + 0.012 - cb) * st; rough += st * 0.2; }
        const nk = nx * K[0] + ny * K[1] + nz * K[2], nr = nx * R[0] + ny * R[1] + nz * R[2];
        const sh = nk > -0.3 ? lit(X + nx * 0.012, Y + ny * 0.012, Z + nz * 0.012, 0.012, 0) : 0;
        const met = m.metal, dif = (1 - met) / Math.PI;
        const rx = 2 * nv * nx - vx, ry = 2 * nv * ny - vy, rz = 2 * nv * nz - vz;
        env(rx, ry, rz, rough, e);
        const fr = (1 - nv) ** 5 * (1 - rough * 0.8), sss = m.skin ? 0.22 : 0;
        const Kd = [0, 1, 2].map((q) => { const w = sss * [1, 0.35, 0.2][q]; return Math.max(0, (nk + w) / (1 + w)); });
        const base = [cr, cg, cb], amb = 0.28 + 0.16 * ny, rd = Math.max(0, nr), occ = m.metal > 0.5 ? 0.55 + 0.45 * sh : 0.35 + 0.65 * sh;
        for (let q = 0; q < 3; q++) { const f0 = 0.04 + (base[q] - 0.04) * met, F = f0 + (1 - f0) * fr; out[q] = base[q] * dif * (Kd[q] * sh * kc[q] + rd * rc[q] + amb) + e[q] * F * (m.skin ? 0.55 : 1) * occ + (m.emissive ? m.emissive[q] : 0); }
        put(k, z, out);
      });
    }
  }
  // Hair uses the same two-lobe highlight as the live shader.
  const spec = (T, N, Vv, Lx, sft, ex) => { let a = T[0] + N[0] * sft, b = T[1] + N[1] * sft, c = T[2] + N[2] * sft, l = Math.hypot(a, b, c); a /= l; b /= l; c /= l; let hx = Lx[0] + Vv[0], hy = Lx[1] + Vv[1], hz = Lx[2] + Vv[2]; l = Math.hypot(hx, hy, hz) || 1; const d = (a * hx + b * hy + c * hz) / l; return ss(-1, 0, d) * Math.sqrt(Math.max(0, 1 - d * d)) ** ex; };
  const ko = kc.map((c) => c / 3.1), ro = rc.map((c) => c / 2.2);
  for (const s of strands) {
    const w = s.world, a = [0, 0, 0], b = [0, 0, 0], cen = new THREE.Vector3(-0.08, 1.9, 0.15).applyMatrix4(s.matrix);
    for (let i = 0; i < s.count; i++) {
      const h1 = Math.sin(i * 78.233) * 43758.5453, vh = h1 - Math.floor(h1);
      for (let k = 0; k < PT - 1; k++) {
        const q = (i * PT + k) * 4;
        if (w[q + 3] <= 0) break;
        proj(w[q], w[q + 1], w[q + 2], a); proj(w[q + 4], w[q + 5], w[q + 6], b);
        const T = norm([w[q + 4] - w[q], w[q + 5] - w[q + 1], w[q + 6] - w[q + 2]]);
        const N = norm([w[q] - cen.x, w[q + 1] - cen.y, w[q + 2] - cen.z]), Vv = norm([P.x - w[q], P.y - w[q + 1], P.z - w[q + 2]]);
        const wk = ss(-0.35, 0.9, N[0] * K[0] + N[1] * K[1] + N[2] * K[2]) * (0.25 + 0.75 * lit(w[q], w[q + 1], w[q + 2], 0.03, 9)), wr = ss(-0.2, 0.9, N[0] * R[0] + N[1] * R[1] + N[2] * R[2]);
        const tk = T[0] * K[0] + T[1] * K[1] + T[2] * K[2], tr = T[0] * R[0] + T[1] * R[1] + T[2] * R[2], dK = Math.sqrt(Math.max(0, 1 - tk * tk)), dR = Math.sqrt(Math.max(0, 1 - tr * tr)), j = (vh - 0.5) * 0.22;
        const s1 = spec(T, N, Vv, K, -0.12 + j, 140) * 0.07, s2 = spec(T, N, Vv, K, 0.16 + j, 26) * 0.42, s3 = spec(T, N, Vv, R, -0.08 + j, 70) * 0.1, s4 = spec(T, N, Vv, R, 0.14 + j, 18) * 0.6;
        const S0 = k / (PT - 1), mixT = Math.min(1, Math.max(0, S0 * 0.75 + (vh - 0.5) * 0.35)), occ = 0.42 + 0.58 * ss(0, 0.5, S0);
        const c3 = [0, 1, 2].map((c) => { const bs = (s.root[c] + (s.tip[c] - s.root[c]) * mixT) * (0.78 + vh * 0.5); return occ * (bs * (0.2 + 0.1 * N[1]) + bs * ko[c] * dK * wk * 1.9 + bs * ro[c] * dR * wr * 1.5 + (s.gloss ?? 1) * ko[c] * wk * (s1 + s2 * (bs * 2.2 + 0.012)) + (s.gloss ?? 1) * ro[c] * wr * (s3 + s4 * (bs * 2 + 0.015))); });
        const hw = Math.max(0.5, ((s.width * w[q + 3]) / a[2]) * S);
        line(a, b, hw, W, H, (x, y, z, t, ac) => { const g = y * W + x; if (z < zb[g]) { const bd = 1 - 0.35 * Math.abs(ac); put(g, z, [c3[0] * bd, c3[1] * bd, c3[2] * bd]); } });
      }
    }
  }
  if (floor) {
    // A dark reflective bench: a soft contact shadow and a faded mirror of the object.
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (col[k * 4 + 3]) continue;
      const dx = (x - W / 2) / S, dy = -(y - H / 2) / S, dir = [f.x + r.x * dx + u.x * dy, f.y + r.y * dx + u.y * dy, f.z + r.z * dx + u.z * dy];
      if (dir[1] >= -1e-3) continue;
      const t = (floor.y - P.y) / dir[1], X = P.x + dir[0] * t, Z = P.z + dir[2] * t, d = Math.hypot(X - L.x, Z - L.z), fade = ss(floor.r, floor.r * 0.3, d);
      const s = lit(X, floor.y + 0.01, Z, 0.02, 0); col.set([0.036 * s * fade, 0.034 * s * fade, 0.032 * s * fade, fade], k * 4);
    }
  }
  const px = Buffer.alloc(W * H * 4);
  const aces = (x) => Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
  for (let k = 0; k < W * H; k++) { for (let c = 0; c < 3; c++) px[k * 4 + c] = Math.round(255 * aces(col[k * 4 + c] * exposure * 0.85) ** (1 / 2.2)); px[k * 4 + 3] = Math.round(255 * Math.min(1, col[k * 4 + 3])); }
  return px;
}
/** Turn a three.js group into render items. */
export function itemsOf(root, texOf = () => null) {
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => { if (!o.isMesh) return; const m = o.material; out.push({ geo: o.geometry, matrix: o.matrixWorld.clone(), mat: { color: m.color.toArray(), metal: m.metalness, rough: m.roughness, emissive: m.emissiveIntensity && m.emissive.r + m.emissive.g + m.emissive.b > 0 ? m.emissive.toArray().map((x) => x * m.emissiveIntensity) : null, map: m.map ? texOf(m.map) : null } }); });
  return out;
}
export async function save(px, W, H, scale, file, bg) {
  let i = sharp(px, { raw: { width: W, height: H, channels: 4 } }).resize(Math.round(W / scale), Math.round(H / scale), { kernel: "lanczos3" });
  if (bg) i = i.flatten({ background: bg });
  await i.webp({ quality: 84, alphaQuality: 90 }).toFile(file);
}
