"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { STYLES, type BeardId } from "@/data/styles";
import { Bust } from "@/three/Bust";
import { StudioLight } from "@/three/StudioLight";

function Cam({ yaw, dist, h }: { yaw: number; dist: number; h: number }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    const a = (yaw * Math.PI) / 180;
    camera.position.set(Math.sin(a) * dist, h + 0.12, Math.cos(a) * dist);
    camera.lookAt(0, h, 0);
  }, [camera, yaw, dist, h]);
  return null;
}
/** Development only: renders single looks for checking and for exporting the preview images. */
export default function Lab() {
  const [s, set] = useState({ slug: "quiff" as string | null, yaw: 28, beard: "stubble" as BeardId, colour: "espresso", length: 1, light: 38, dist: 4.4, h: 0.32, bg: "#0a0a0b" });
  useEffect(() => { (window as unknown as Record<string, unknown>).lab = { set: (p: object) => set((o) => ({ ...o, ...p })), slugs: STYLES.map((x) => x.slug) }; }, []);
  return (
    <div style={{ position: "fixed", inset: 0, background: s.bg }}>
      <Canvas shadows="percentage" dpr={1} gl={{ preserveDrawingBuffer: true, antialias: true }} camera={{ fov: 32, near: 0.1, far: 40 }}>
        <color attach="background" args={[s.bg]} />
        <Cam yaw={s.yaw} dist={s.dist} h={s.h} />
        <StudioLight intensity={0.5} />
        <directionalLight position={[-3, 2.5, -4]} intensity={2.2} color="#cfd8e6" />
        <Suspense fallback={null}><Bust slug={s.slug} beard={s.beard} colour={s.colour} length={s.length} light={s.light} /></Suspense>
      </Canvas>
    </div>
  );
}
