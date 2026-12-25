import * as THREE from "three";

export function capeOf(src: THREE.BufferGeometry) {
  // Barber's cape: the shoulders of the scan, lifted off the skin.
  const g = src.clone();
  const p = g.attributes.position, n = g.attributes.normal, idx = src.index!;
  const keep: number[] = [];
  const edge = (i: number) => -1.02 - Math.max(0, -(p.getZ(i) + 0.4)) * -0.28;
  for (let i = 0; i < idx.count; i += 3) {
    const t = [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)];
    if (t.some((v) => p.getY(v) < edge(v))) keep.push(...t);
  }
  const q = p.clone() as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    // Points above the collar are pulled down to it, which gives a clean neckline.
    const y = Math.min(p.getY(i), edge(i));
    const off = 0.07 + Math.min(0.16, Math.max(0, -1.2 - y) * 0.1);
    q.setXYZ(i, p.getX(i) + n.getX(i) * off, y + n.getY(i) * off, p.getZ(i) + n.getZ(i) * off);
  }
  g.setAttribute("position", q);
  g.setIndex(keep);
  g.computeVertexNormals();
  return g;
}
