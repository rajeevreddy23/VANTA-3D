"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Bust, type BustProps } from "./Bust";
import { StudioLight } from "./StudioLight";

export type Pose = { yaw: number; pitch: number; zoom: number };
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Drag turns, wheel or pinch zooms, and the page keeps scrolling when you swipe up or down. */
function Rig({ pose, y, dist, shift, parallax, wheel, spin }: { pose: RefObject<Pose>; y: number; dist: number; shift: number; parallax: boolean; wheel: boolean; spin: boolean }) {
  const { camera, gl, size } = useThree(), cur = useRef({ yaw: pose.current.yaw - 26, pitch: 0, zoom: 1.12 }), held = useRef(false);
  useEffect(() => {
    const el = gl.domElement, pts = new Map<number, [number, number]>();
    let gap = 0;
    el.style.touchAction = "pan-y"; el.style.cursor = "grab";
    const down = (e: PointerEvent) => { pts.set(e.pointerId, [e.clientX, e.clientY]); held.current = true; el.style.cursor = "grabbing"; if (e.pointerType === "mouse") el.setPointerCapture(e.pointerId); gap = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) pose.current.zoom = clamp((pose.current.zoom * gap) / g, 0.62, 1.25); gap = g; return; }
      pose.current.yaw -= dx * 0.42;
      if (e.pointerType === "mouse") pose.current.pitch = clamp(pose.current.pitch + dy * 0.2, -14, 34);
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); gap = 0; if (!pts.size) { held.current = false; el.style.cursor = "grab"; } };
    const roll = (e: WheelEvent) => { if (!wheel && !e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); pose.current.zoom = clamp(pose.current.zoom * (1 + e.deltaY * 0.0009), 0.62, 1.25); };
    el.addEventListener("pointerdown", down); addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); el.addEventListener("wheel", roll, { passive: false });
    return () => { el.removeEventListener("pointerdown", down); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); el.removeEventListener("wheel", roll); };
  }, [gl, pose, wheel]);
  useFrame((s, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 6), c = cur.current;
    if (spin && !held.current) pose.current.yaw += Math.min(dt, 0.05) * 7;
    c.yaw += (pose.current.yaw - c.yaw) * k; c.pitch += (pose.current.pitch - c.pitch) * k; c.zoom += (pose.current.zoom - c.zoom) * k;
    const a = ((c.yaw + (parallax ? s.pointer.x * 5 : 0)) * Math.PI) / 180, b = ((c.pitch + (parallax ? -s.pointer.y * 3 : 0)) * Math.PI) / 180;
    // Narrow frames need more distance to keep the whole head in.
    const d = dist * c.zoom * Math.max(1, 0.86 / (size.width / size.height));
    camera.position.set(Math.sin(a) * Math.cos(b) * d, y + 0.1 + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
    camera.lookAt(0, y, 0);
    (camera as THREE.PerspectiveCamera).setViewOffset(size.width, size.height, -shift * size.width, 0, size.width, size.height);
  });
  return null;
}
export type ViewerProps = Omit<BustProps, "onReady"> & { pose: RefObject<Pose>; y?: number; dist?: number; shift?: number; parallax?: boolean; wheel?: boolean; spin?: boolean; active?: boolean; onReady?: () => void; canvasRef?: RefObject<HTMLCanvasElement | null> };
export default function Viewer({ pose, y = 0.34, dist = 5, shift = 0, parallax = false, wheel = false, spin = false, active = true, canvasRef, quality = "high", ...bust }: ViewerProps) {
  return (
    <Canvas shadows={quality === "high" ? "percentage" : false} dpr={quality === "high" ? [1, 1.75] : [1, 1.5]} frameloop={active ? "always" : "never"} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: !!canvasRef, powerPreference: "high-performance" }}
      camera={{ fov: 32, near: 0.1, far: 40, position: [0, y, dist] }} onCreated={({ gl }) => { if (canvasRef) canvasRef.current = gl.domElement; gl.domElement.setAttribute("aria-hidden", "true"); }}>
      <Rig {...{ pose, y, dist, shift, parallax, wheel, spin }} />
      <StudioLight intensity={0.5} />
      <directionalLight position={[-3, 2.5, -4]} intensity={2.2} color="#cfd8e6" />
      <Suspense fallback={null}><Bust quality={quality} shadows={quality === "high"} {...bust} /></Suspense>
    </Canvas>
  );
}

/** Hair on its own over a photo. The point between the eyes of the scan sits at the origin, so a fit made from eye and chin markers lands exactly. */
export function Overlay({ fit, canvasRef, ...bust }: Omit<BustProps, "onReady"> & { fit: { x: number; y: number; size: number; turn: number; tilt: number; nod: number }; canvasRef: RefObject<HTMLCanvasElement | null>; onReady?: () => void }) {
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }} camera={{ fov: 18, near: 0.1, far: 60, position: [0, 0, 10] }} onCreated={({ gl }) => { canvasRef.current = gl.domElement; }} style={{ pointerEvents: "none" }}>
      <Placed fit={fit}><Suspense fallback={null}><Bust {...bust} hairOnly shadows={false} /></Suspense></Placed>
    </Canvas>
  );
}
function Placed({ fit, children }: { fit: { x: number; y: number; size: number; turn: number; tilt: number; nod: number }; children: React.ReactNode }) {
  const { viewport } = useThree(), r = Math.PI / 180;
  const rot = useMemo(() => new THREE.Euler(fit.nod * r, fit.turn * r, -fit.tilt * r, "ZXY"), [fit.nod, fit.turn, fit.tilt, r]);
  return <group position={[fit.x * viewport.width, -fit.y * viewport.height, 0]} rotation={rot} scale={(fit.size * viewport.height) / 2}><group position={[0.016, -0.163, -0.82]}>{children}</group></group>;
}
