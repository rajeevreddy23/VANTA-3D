"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { openScissors, pole, scissors } from "./props";
import { StudioLight } from "./StudioLight";
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 to 1.9 s light climbs the pole; 1.9 to 3.6 s the scissors close; then the camera pushes through. */
function Scene() {
  const p = useMemo(pole, []), s = useMemo(scissors, []), beam = useRef<THREE.PointLight>(null), start = useRef<number | null>(null), sg = useRef<THREE.Group>(null), pg = useRef<THREE.Group>(null);
  const camera = useThree((x) => x.camera), narrow = useThree((x) => x.size.width < x.size.height);
  useFrame((st, dt) => {
    start.current ??= st.clock.elapsedTime;
    const t = st.clock.elapsedTime - start.current;
    p.getObjectByName("spin")!.rotation.y += Math.min(dt, 0.05) * 2.2;
    beam.current!.position.set(0.7, -1.3 + ss(0.2, 1.8, t) * 2.7, 0.8);
    beam.current!.intensity = 9 * ss(0.1, 0.5, t) * (1 - ss(1.9, 2.4, t));
    pg.current!.position.x = -ss(1.7, 2.6, t) * (narrow ? 1.2 : 2.6);
    sg.current!.scale.setScalar(0.001 + 0.62 * ss(1.8, 2.5, t));
    sg.current!.rotation.z = -0.5 + ss(1.8, 3.2, t) * 0.5;
    openScissors(s, 0.42 - 0.4 * ss(2.4, 2.75, t) + 0.36 * ss(2.8, 3.1, t) - 0.36 * ss(3.2, 3.45, t));
    camera.position.set(0, 0, (narrow ? 5.4 : 4) - ss(0, 3, t) * 0.4 - ss(3.4, 4.3, t) * 3);
  });
  return (<><group ref={pg}><primitive object={p} /></group><group ref={sg} position={[0, 0.15, 0.4]}><primitive object={s} /></group><pointLight ref={beam} color="#ffe3b8" distance={2.6} intensity={0} /><StudioLight intensity={0.55} /></>);
}
export default function IntroScene() { return <Canvas dpr={[1, 1.5]} camera={{ fov: 40, position: [0, 0, 4] }}><Scene /></Canvas>; }
