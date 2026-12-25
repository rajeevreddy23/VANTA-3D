/**
 * Everything on the VANTA bench, modelled in code. No downloads, no licences to track.
 * Used by the live scenes and by scripts/render-looks.mjs for the still images.
 */
import * as THREE from "three";

export type Finish = "chrome" | "steel" | "gold" | "black" | "leather" | "rubber" | "bristle" | "wood" | "white" | "red" | "blue" | "glow" | "glass" | "satin";
const SPEC: Record<Finish, THREE.MeshStandardMaterialParameters> = {
  chrome: { color: "#e3e5e8", metalness: 1, roughness: 0.12 },
  steel: { color: "#aeb2b8", metalness: 1, roughness: 0.32 },
  gold: { color: "#d3b27c", metalness: 1, roughness: 0.24 },
  black: { color: "#121214", metalness: 0.25, roughness: 0.36 },
  satin: { color: "#1f2023", metalness: 0.6, roughness: 0.5 },
  leather: { color: "#17130f", metalness: 0, roughness: 0.46 },
  rubber: { color: "#0a0a0b", metalness: 0, roughness: 0.85 },
  bristle: { color: "#c9b99a", metalness: 0, roughness: 0.95 },
  wood: { color: "#3b2415", metalness: 0, roughness: 0.55 },
  white: { color: "#e9e7e1", metalness: 0, roughness: 0.3 },
  red: { color: "#7d1c1c", metalness: 0.1, roughness: 0.3 },
  blue: { color: "#1b2c4f", metalness: 0.1, roughness: 0.3 },
  glow: { color: "#ffe2b8", emissive: "#ffd9a0", emissiveIntensity: 2.2, roughness: 1 },
  glass: { color: "#20242a", metalness: 0.2, roughness: 0.05 },
};
const cache = new Map<string, THREE.MeshStandardMaterial>();
export function finish(f: Finish) {
  let m = cache.get(f);
  if (!m) cache.set(f, (m = new THREE.MeshStandardMaterial(SPEC[f])));
  return m;
}
export function tint(color: string, roughness = 0.35, metalness = 0.1) {
  const k = `${color}${roughness}${metalness}`;
  let m = cache.get(k);
  if (!m) cache.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness })));
  return m;
}

type V = [number, number, number];
function add(g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, at: V = [0, 0, 0], rot: V = [0, 0, 0], scale: V = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...at); m.rotation.set(...rot); m.scale.set(...scale);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
const cyl = (r1: number, r2: number, h: number, n = 40) => new THREE.CylinderGeometry(r1, r2, h, n);
const lathe = (pts: [number, number][], n = 56) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** A box with softened edges, cheap enough to use everywhere. */
export function soft(w: number, h: number, d: number, r = 0.04, seg = 4) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2);
  const b = Math.min(r * 0.8, d * 0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelSize: b * 0.7, bevelThickness: b, bevelSegments: seg, curveSegments: seg + 2 });
  g.translate(0, 0, -(d - b * 2) / 2);
  return g;
}
const extrude = (s: THREE.Shape, depth: number, bevel = 0.01) => {
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 });
  g.translate(0, 0, -depth / 2);
  return g;
};

/** Length is about 2.4 along y, tips up. Children "a" and "b" rotate around the screw. */
export function scissors() {
  const g = new THREE.Group();
  for (const side of [1, -1]) {
    const arm = new THREE.Group();
    arm.name = side > 0 ? "a" : "b";
    const blade = new THREE.Shape();
    blade.moveTo(-0.02 * side, 1.42); blade.quadraticCurveTo(0.13 * side, 0.7, 0.13 * side, 0.02); blade.lineTo(0.05 * side, -0.16); blade.lineTo(-0.1 * side, -0.12); blade.quadraticCurveTo(-0.03 * side, 0.6, -0.02 * side, 1.42);
    add(arm, extrude(blade, 0.022, 0.012), finish("chrome"), [0, 0, 0.028 * side]);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.03 * side, -0.08, 0.02 * side), new THREE.Vector3(-0.13 * side, -0.4, 0.01 * side), new THREE.Vector3(-0.15 * side, -0.72, 0)]);
    add(arm, new THREE.TubeGeometry(path, 24, 0.048, 14), finish("chrome"));
    add(arm, new THREE.TorusGeometry(0.17, 0.042, 16, 44), finish("chrome"), [-0.25 * side, -0.88, 0], [0, 0, 0], [1, 1.22, 1]);
    add(arm, new THREE.TorusGeometry(0.135, 0.022, 10, 40), finish("rubber"), [-0.25 * side, -0.88, 0], [0, 0, 0], [1, 1.22, 1]);
    if (side < 0) {
      const rest = new THREE.CatmullRomCurve3([new THREE.Vector3(0.33, -1.06, 0), new THREE.Vector3(0.42, -1.2, 0.01), new THREE.Vector3(0.43, -1.34, 0.03)]);
      add(arm, new THREE.TubeGeometry(rest, 12, 0.024, 10), finish("chrome"));
    }
    g.add(arm);
  }
  add(g, cyl(0.062, 0.062, 0.12, 32), finish("gold"), [0, 0, 0], [Math.PI / 2, 0, 0]);
  add(g, soft(0.08, 0.012, 0.012, 0.004, 2), finish("rubber"), [0, 0, 0.064], [0, 0, 0.6]);
  openScissors(g, 0.2);
  return g;
}
export function openScissors(g: THREE.Object3D, angle: number) {
  const a = g.getObjectByName("a"), b = g.getObjectByName("b");
  if (a) a.rotation.z = -angle;
  if (b) b.rotation.z = angle;
}

export function clippers() {
  const g = new THREE.Group();
  const body = new THREE.Shape();
  body.moveTo(-0.27, 0.62); body.quadraticCurveTo(-0.2, 0.1, -0.23, -0.5); body.quadraticCurveTo(-0.24, -0.98, 0, -1); body.quadraticCurveTo(0.24, -0.98, 0.23, -0.5); body.quadraticCurveTo(0.2, 0.1, 0.27, 0.62); body.closePath();
  add(g, extrude(body, 0.2, 0.09), finish("black"));
  add(g, soft(0.6, 0.16, 0.3, 0.04), finish("gold"), [0, 0.7, 0]);
  add(g, soft(0.62, 0.17, 0.05, 0.015, 2), finish("chrome"), [0, 0.86, 0.09], [-0.18, 0, 0]);
  for (let i = 0; i < 21; i++) add(g, new THREE.BoxGeometry(0.014, 0.11, 0.028), finish("chrome"), [-0.28 + i * 0.028, 0.97, 0.075], [-0.18, 0, 0]);
  add(g, soft(0.52, 0.12, 0.04, 0.012, 2), finish("steel"), [0, 0.88, 0.03], [-0.18, 0, 0]);
  add(g, soft(0.1, 0.24, 0.05, 0.045), finish("steel"), [0, 0.18, 0.2]);
  add(g, soft(0.05, 0.36, 0.05, 0.02), finish("chrome"), [0.31, 0.36, 0.02], [0, 0, 0.12]);
  add(g, new THREE.TorusGeometry(0.235, 0.012, 10, 44), finish("gold"), [0, -0.42, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
  add(g, cyl(0.035, 0.03, 0.16, 20), finish("rubber"), [0, -1.13, 0]);
  return g;
}

export function comb() {
  const g = new THREE.Group();
  add(g, soft(1.7, 0.14, 0.055, 0.03), finish("black"), [0, 0.2, 0]);
  for (let i = 0; i < 46; i++) {
    const fine = i > 21, x = fine ? -0.03 + (i - 22) * 0.036 : -0.8 + i * 0.0355;
    if (!fine && i % 2) continue;
    add(g, new THREE.BoxGeometry(fine ? 0.014 : 0.026, 0.33, 0.03), finish("black"), [x, 0, 0]);
  }
  return g;
}

export function brush() {
  const g = new THREE.Group();
  add(g, lathe([[0, -0.62], [0.17, -0.62], [0.2, -0.56], [0.15, -0.38], [0.11, -0.2], [0.15, -0.04], [0.19, 0.04], [0.19, 0.1], [0, 0.1]]), finish("black"));
  add(g, cyl(0.196, 0.196, 0.05), finish("gold"), [0, 0.09, 0]);
  add(g, lathe(new THREE.SplineCurve([[0.17, 0.1], [0.23, 0.32], [0.29, 0.52], [0.27, 0.66], [0.17, 0.76], [0, 0.79]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(28).map((p) => [Math.max(0, p.x), p.y] as [number, number])), finish("bristle"));
  return g;
}

export function razor() {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.95, 0.03); s.quadraticCurveTo(1.03, 0.12, 0.98, 0.22); s.lineTo(0.05, 0.19); s.closePath();
  const blade = new THREE.Group();
  add(blade, extrude(s, 0.018, 0.006), finish("chrome"));
  blade.rotation.z = 0.5;
  g.add(blade);
  add(g, soft(1.1, 0.13, 0.08, 0.05), finish("wood"), [0.5, -0.1, 0], [0, 0, -0.08]);
  add(g, cyl(0.045, 0.045, 0.12, 24), finish("gold"), [0, 0.02, 0], [Math.PI / 2, 0, 0]);
  return g;
}

export function dryer() {
  const g = new THREE.Group();
  const T = Math.PI / 2;
  add(g, lathe([[0, -0.52], [0.2, -0.52], [0.32, -0.42], [0.36, -0.2], [0.33, 0.1], [0.24, 0.42], [0.2, 0.62], [0.17, 0.62], [0.17, 0.4]]), finish("black"), [0, 0.4, 0], [0, 0, -T]);
  add(g, cyl(0.215, 0.235, 0.09), finish("gold"), [0.5, 0.4, 0], [0, 0, -T]);
  add(g, soft(0.44, 0.08, 0.16, 0.03), finish("black"), [0.72, 0.4, 0], [0, T, 0]);
  for (let i = 0; i < 4; i++) add(g, new THREE.TorusGeometry(0.06 + i * 0.05, 0.009, 8, 36), finish("chrome"), [-0.53 + i * 0.008, 0.4, 0], [0, T, 0]);
  add(g, soft(0.2, 0.86, 0.19, 0.085), finish("black"), [-0.05, -0.32, 0], [0, 0, 0.12]);
  add(g, soft(0.06, 0.16, 0.03, 0.02, 2), finish("steel"), [0.075, -0.05, 0], [0, T, 0]);
  return g;
}

/** Closed container shapes used for both the shelf and the shop. */
export type Form = "jar" | "bottle" | "pump" | "dropper" | "spray" | "kit";
export function vessel(form: Form, color = "#1a1a1c", label?: THREE.Texture) {
  const g = new THREE.Group();
  const body = tint(color, form === "jar" ? 0.28 : 0.22, 0.15);
  const wrap = (r: number, h: number, y: number) => {
    const m = label ? new THREE.MeshStandardMaterial({ map: label, roughness: 0.55 }) : finish("gold");
    add(g, new THREE.CylinderGeometry(r, r, label ? h : 0.025, 64, 1, true, -Math.PI, Math.PI * 2), m, [0, y, 0]);
  };
  if (form === "jar") {
    add(g, lathe([[0, 0], [0.5, 0], [0.55, 0.05], [0.55, 0.44], [0.5, 0.47], [0, 0.47]]), body);
    add(g, lathe([[0, 0.47], [0.54, 0.47], [0.565, 0.5], [0.565, 0.68], [0.54, 0.71], [0, 0.71]]), finish("gold"));
    wrap(0.553, 0.3, 0.245);
  } else if (form === "bottle" || form === "pump") {
    add(g, lathe([[0, 0], [0.31, 0], [0.35, 0.05], [0.35, 1.08], [0.3, 1.19], [0.14, 1.25], [0.14, 1.32], [0, 1.32]]), body);
    wrap(0.353, 0.62, 0.56);
    if (form === "bottle") add(g, lathe([[0, 1.28], [0.17, 1.28], [0.18, 1.3], [0.18, 1.52], [0.165, 1.54], [0, 1.54]]), finish("gold"));
    else {
      add(g, cyl(0.17, 0.17, 0.14), finish("gold"), [0, 1.35, 0]); add(g, cyl(0.04, 0.04, 0.24, 20), finish("chrome"), [0, 1.5, 0]);
      add(g, soft(0.3, 0.09, 0.15, 0.03), finish("gold"), [0.06, 1.63, 0]); add(g, cyl(0.03, 0.03, 0.18, 16), finish("gold"), [0.26, 1.6, 0], [0, 0, 1.25]);
    }
  } else if (form === "dropper") {
    add(g, lathe([[0, 0], [0.27, 0], [0.31, 0.05], [0.31, 0.62], [0.26, 0.74], [0.12, 0.8], [0.12, 0.86], [0, 0.86]]), body);
    wrap(0.313, 0.42, 0.34);
    add(g, cyl(0.145, 0.145, 0.18), finish("gold"), [0, 0.92, 0]);
    add(g, lathe([[0.09, 1.0], [0.1, 1.08], [0.095, 1.22], [0.06, 1.29], [0, 1.3]]), finish("rubber"));
  } else if (form === "spray") {
    add(g, lathe([[0, 0], [0.25, 0], [0.29, 0.05], [0.29, 1.2], [0.24, 1.3], [0.12, 1.34], [0, 1.34]]), body);
    wrap(0.293, 0.66, 0.6);
    add(g, cyl(0.12, 0.14, 0.12), finish("gold"), [0, 1.39, 0]); add(g, soft(0.2, 0.15, 0.17, 0.04), finish("gold"), [0.02, 1.5, 0]);
    add(g, cyl(0.018, 0.018, 0.02, 12), finish("rubber"), [0.13, 1.52, 0], [0, 0, 1.57]);
  } else {
    add(g, soft(1.7, 0.42, 0.95, 0.05), finish("leather"), [0, 0.21, 0]);
    add(g, soft(1.72, 0.03, 0.97, 0.01), finish("gold"), [0, 0.42, 0]);
    const j = vessel("jar", color, label); j.scale.setScalar(0.62); j.position.set(-0.52, 0.42, 0.05); g.add(j);
    const d = vessel("dropper", color, label); d.scale.setScalar(0.72); d.position.set(0.02, 0.42, 0); g.add(d);
    const b = brush(); b.scale.setScalar(0.62); b.position.set(0.5, 0.81, 0.05); g.add(b);
  }
  return g;
}

/** Stripes are real geometry so the pole needs no texture. Child "spin" turns. */
export function pole() {
  const g = new THREE.Group();
  const spin = new THREE.Group();
  spin.name = "spin";
  const H = 1.5, R = 0.2, N = 6;
  const mats = [finish("white"), finish("gold"), finish("white"), finish("black"), finish("white"), finish("steel")];
  for (let s = 0; s < N; s++) {
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    const rows = 48, cols = 6;
    for (let y = 0; y <= rows; y++) for (let c = 0; c <= cols; c++) {
      const a = ((s + c / cols) / N) * Math.PI * 2 + (y / rows) * Math.PI * 2.4;
      pos.push(Math.sin(a) * R, (y / rows - 0.5) * H, Math.cos(a) * R); nor.push(Math.sin(a), 0, Math.cos(a));
    }
    for (let y = 0; y < rows; y++) for (let c = 0; c < cols; c++) { const i = y * (cols + 1) + c; idx.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
    add(spin, geo, mats[s]);
  }
  g.add(spin);
  for (const d of [1, -1]) {
    const cap = lathe([[0, 0.98], [0.06, 0.97], [0.1, 0.9], [0.09, 0.86], [0.2, 0.84], [0.27, 0.78], [0.27, 0.74], [0.235, 0.73], [0.235, 0.7], [0, 0.7]]);
    add(g, cap, finish("chrome"), [0, 0, 0], d > 0 ? [0, 0, 0] : [Math.PI, 0, 0]);
    add(g, new THREE.TorusGeometry(0.238, 0.012, 10, 48), finish("gold"), [0, 0.72 * d, 0], [Math.PI / 2, 0, 0]);
  }
  return g;
}

/** Roughly life size in metres, facing +z. */
export function chair() {
  const g = new THREE.Group();
  const L = finish("leather"), C = finish("chrome"), G = finish("gold");
  add(g, lathe([[0, 0], [0.34, 0], [0.36, 0.02], [0.34, 0.045], [0.14, 0.07], [0.075, 0.12], [0.07, 0.36], [0, 0.36]]), C);
  add(g, cyl(0.1, 0.12, 0.05), G, [0, 0.36, 0]);
  add(g, soft(0.54, 0.05, 0.52, 0.02), C, [0, 0.4, 0]);
  add(g, soft(0.54, 0.15, 0.54, 0.06), L, [0, 0.5, 0.02]);
  const back = new THREE.Group();
  add(back, soft(0.52, 0.62, 0.13, 0.07), L, [0, 0.33, 0]);
  for (const x of [-0.13, 0, 0.13]) add(back, soft(0.115, 0.52, 0.05, 0.025), L, [x, 0.33, 0.065]);
  add(back, soft(0.5, 0.6, 0.03, 0.06), C, [0, 0.33, -0.075]);
  add(back, cyl(0.018, 0.018, 0.2, 16), C, [-0.07, 0.7, 0]); add(back, cyl(0.018, 0.018, 0.2, 16), C, [0.07, 0.7, 0]);
  add(back, soft(0.3, 0.16, 0.1, 0.05), L, [0, 0.84, 0.02]);
  back.position.set(0, 0.55, -0.23); back.rotation.x = -0.14;
  g.add(back);
  for (const s of [1, -1]) {
    add(g, soft(0.075, 0.05, 0.48, 0.02), L, [0.33 * s, 0.76, 0]);
    add(g, soft(0.05, 0.025, 0.5, 0.01), C, [0.33 * s, 0.722, 0]);
    add(g, soft(0.035, 0.34, 0.05, 0.015), C, [0.31 * s, 0.56, 0.17]); add(g, soft(0.035, 0.34, 0.05, 0.015), C, [0.31 * s, 0.56, -0.17]);
    add(g, cyl(0.03, 0.03, 0.02, 24), G, [0.35 * s, 0.7, 0.235], [0, 0, Math.PI / 2]);
    add(g, soft(0.03, 0.42, 0.04, 0.012), C, [0.17 * s, 0.28, 0.4], [-0.55, 0, 0]);
  }
  add(g, soft(0.44, 0.035, 0.2, 0.015), C, [0, 0.13, 0.55], [0.35, 0, 0]);
  for (let i = -3; i <= 3; i++) add(g, soft(0.012, 0.014, 0.18, 0.004, 2), finish("rubber"), [i * 0.055, 0.152, 0.555], [0.35, 0, 0]);
  add(g, cyl(0.012, 0.012, 0.34, 14), C, [0.2, 0.22, -0.14], [0, 0, -1.0]);
  add(g, new THREE.SphereGeometry(0.026, 20, 16), G, [0.35, 0.312, -0.14]);
  return g;
}
