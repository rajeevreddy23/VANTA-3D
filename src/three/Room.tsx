"use client";
import { Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { HOTSPOTS, type Spot } from "@/data/room";
import { brush, chair, clippers, comb, dryer, finish, openScissors, pole, razor, scissors, soft, tint, vessel } from "./props";
import { StudioLight } from "./StudioLight";

const PATH = new THREE.CatmullRomCurve3([[-2.6, 1.75, 3.7], [-1.5, 1.45, 2.5], [1.35, 1.25, 1.75], [0.95, 1.42, -0.15], [-0.55, 1.35, -0.35], [-1.0, 1.55, 0.7], [0, 1.6, 3.2]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
const LOOK = new THREE.CatmullRomCurve3([[0.2, 1.0, -0.6], [0, 0.85, 0], [-0.1, 0.8, -0.1], [0.55, 1.02, -1.5], [-0.75, 1.15, -1.55], [-2.1, 1.5, -1.2], [0, 1.05, -0.6]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));

function build() {
  const g = new THREE.Group();
  const put = (o: THREE.Object3D, at: [number, number, number], rot: [number, number, number] = [0, 0, 0], s = 1) => { o.position.set(...at); o.rotation.set(...rot); o.scale.setScalar(s); g.add(o); return o; };
  const box = (w: number, h: number, d: number, m: THREE.Material, at: [number, number, number]) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); x.castShadow = x.receiveShadow = true; return put(x, at); };
  const wall = tint("#26252a", 0.82, 0), floor = tint("#101012", 0.28, 0.35), stone = tint("#302e2f", 0.22, 0.1), oak = tint("#4a3220", 0.5, 0);
  box(9, 0.1, 9, floor, [0, -0.05, 0.5]); box(9, 3.6, 0.1, wall, [0, 1.8, -1.95]); box(0.1, 3.6, 9, wall, [-3, 1.8, 0.5]); box(0.1, 3.6, 9, wall, [3.4, 1.8, 0.5]);
  for (let i = 0; i < 17; i++) box(0.05, 3.6, 0.06, oak, [1.75 + i * 0.1, 1.8, -1.88]);
  box(3.2, 0.07, 0.55, stone, [0, 0.86, -1.62]); box(3.1, 0.3, 0.48, oak, [0, 0.66, -1.65]); box(3.1, 0.012, 0.02, finish("gold"), [0, 0.8, -1.405]);
  // Mirror with a lit frame.
  put(new THREE.Mesh(soft(1.28, 1.62, 0.03, 0.12), finish("glow")), [0, 1.86, -1.885]);
  put(new THREE.Mesh(soft(1.2, 1.54, 0.04, 0.1), new THREE.MeshStandardMaterial({ color: "#8f959e", metalness: 1, roughness: 0.06 })), [0, 1.86, -1.86]);
  for (const y of [1.45, 1.85]) { box(0.95, 0.035, 0.22, oak, [-1.4, y, -1.79]); }
  box(0.95, 0.008, 0.01, finish("glow"), [-1.4, 1.828, -1.69]);
  const V: [Parameters<typeof vessel>[0], string][] = [["jar", "#1a1a1c"], ["dropper", "#2a1a0e"], ["bottle", "#16181c"], ["pump", "#8f7d5c"], ["spray", "#2c3a44"], ["jar", "#5b4a38"], ["bottle", "#8f7d5c"], ["dropper", "#1a1a1c"]];
  V.forEach(([f, c], i) => put(vessel(f, c), [-1.77 + (i % 4) * 0.245, i < 4 ? 1.468 : 1.868, -1.78], [0, 0.4, 0], 0.16));
  put(chair(), [0, 0, 0], [0, 0.35, 0], 1.12);
  const sc = put(scissors(), [0.32, 0.91, -1.5], [-Math.PI / 2, 0, -0.9], 0.105); sc.name = "scissors";
  put(comb(), [0.55, 0.905, -1.6], [-Math.PI / 2, 0, 0.35], 0.12);
  put(clippers(), [0.86, 0.93, -1.52], [-Math.PI / 2, 0, 0.5], 0.14);
  put(razor(), [1.02, 0.91, -1.66], [-Math.PI / 2, 0, 0.2], 0.12);
  put(brush(), [1.3, 1.0, -1.62], [0, 0, 0], 0.17);
  put(dryer(), [-0.62, 1.03, -1.55], [0, 0.5, 0], 0.21);
  const p = put(pole(), [-2.55, 1.6, -1.35], [0, 0, 0], 0.62); p.name = "pole";
  box(0.4, 0.05, 0.05, finish("steel"), [-2.8, 1.6, -1.35]);
  box(2.4, 0.03, 0.05, finish("glow"), [0, 3.1, 0.1]); box(2.4, 0.05, 0.09, finish("satin"), [0, 3.135, 0.1]);
  return g;
}
function Scene({ progress, open, setOpen, light }: { progress: RefObject<number>; open: string | null; setOpen: (id: string | null) => void; light: boolean }) {
  const g = useMemo(build, []), camera = useThree((s) => s.camera), size = useThree((s) => s.size), t = useRef(0), a = useMemo(() => new THREE.Vector3(), []), b = useMemo(() => new THREE.Vector3(), []);
  const spin = useMemo(() => g.getObjectByName("spin"), [g]), snip = useMemo(() => g.getObjectByName("scissors"), [g]);
  useFrame((s, dt) => {
    const d = Math.min(dt, 0.05);
    t.current += (progress.current - t.current) * (1 - Math.exp(-d * 5));
    const u = Math.min(1, Math.max(0, t.current));
    PATH.getPoint(u, a); LOOK.getPoint(u, b);
    a.x += s.pointer.x * 0.06; a.y += s.pointer.y * 0.04;
    camera.position.copy(a); camera.lookAt(b);
    const c = camera as THREE.PerspectiveCamera, fov = size.width < size.height ? 62 : 42;
    if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
    if (spin) spin.rotation.y += d * 0.9;
    if (snip) openScissors(snip, 0.2 + Math.sin(s.clock.elapsedTime * 1.6) * 0.12);
  });
  return (
    <>
      <primitive object={g} />
      {HOTSPOTS.map((h: Spot) => (
        <Html key={h.id} position={h.at} center zIndexRange={[20, 0]}>
          <button type="button" aria-label={`About the ${h.name.toLowerCase()}`} aria-expanded={open === h.id} onClick={() => setOpen(open === h.id ? null : h.id)} className="group relative grid size-11 place-items-center">
            <span className={`absolute size-7 rounded-full border border-paper/70 transition-transform duration-500 group-hover:scale-125 ${open === h.id ? "scale-125 bg-gold/30" : ""}`} /><span className="size-2 rounded-full bg-paper" />
          </button>
        </Html>
      ))}
      <StudioLight intensity={0.95} />
      <spotLight position={[0.4, 3.1, 1.2]} angle={0.75} penumbra={0.9} intensity={62} color="#ffe6c6" castShadow={!light} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <pointLight position={[0, 1.9, -1.4]} intensity={7} distance={5} color="#ffd9a0" />
      <pointLight position={[1.9, 1.7, 0.4]} intensity={5} distance={4.5} color="#ffd9a0" />
      <pointLight position={[-2.2, 2.1, -0.6]} intensity={6} distance={4.5}  color="#dfe7f4" />
    </>
  );
}
export default function Room({ active, light, ...p }: { active: boolean; light: boolean; progress: RefObject<number>; open: string | null; setOpen: (id: string | null) => void }) {
  return <Canvas shadows={light ? false : "percentage"} dpr={light ? [1, 1.4] : [1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 42, near: 0.05, far: 20, position: [-2.6, 1.75, 3.7] }} style={{ touchAction: "pan-y" }}><color attach="background" args={["#070708"]} /><fog attach="fog" args={["#070708", 6, 12]} /><Scene {...p} light={light} /></Canvas>;
}
