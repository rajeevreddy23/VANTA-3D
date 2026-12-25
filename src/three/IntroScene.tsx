"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { chair, openScissors, pole, scissors } from "./props";
import { StudioLight } from "./StudioLight";
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 0 to 1.9 s light climbs the pole; 1.9 to 3.4 s the scissors cut; then the room lights up and the camera pushes past them. */
function Scene() {
  const p = useMemo(pole, []), s = useMemo(scissors, []), c = useMemo(chair, []), room = useRef<THREE.Group>(null), key = useRef<THREE.SpotLight>(null), rim = useRef<THREE.PointLight>(null), glow = useRef<THREE.MeshBasicMaterial>(null), beam = useRef<THREE.PointLight>(null), start = useRef<number | null>(null), sg = useRef<THREE.Group>(null), pg = useRef<THREE.Group>(null);
  const camera = useThree((x) => x.camera), narrow = useThree((x) => x.size.width < x.size.height);
  useFrame((st, dt) => {
    start.current ??= st.clock.elapsedTime;
    const t = st.clock.elapsedTime - start.current;
    p.getObjectByName("spin")!.rotation.y += Math.min(dt, 0.05) * 2.2;
    beam.current!.position.set(0.7, -1.3 + ss(0.2, 1.8, t) * 2.7, 0.8);
    beam.current!.intensity = 9 * ss(0.1, 0.5, t) * (1 - ss(1.9, 2.4, t));
    pg.current!.position.x = -ss(1.7, 2.6, t) * (narrow ? 1.2 : 2.6);
    sg.current!.scale.setScalar(0.001 + 0.62 * ss(1.8, 2.5, t));
    sg.current!.rotation.set(0, -0.55 + ss(1.8, 3.6, t) * 0.8, -0.5 + ss(1.8, 3.2, t) * 0.5);
    const lit = ss(3.05, 4.1, t), away = ss(3.4, 4.5, t);
    sg.current!.position.set(away * (narrow ? 0.9 : 1.7), 0.15 + away * 0.5, 0.4 + away * 1.6);
    room.current!.visible = lit > 0; room.current!.rotation.y = 0.75 - ss(3, 5.2, t) * 0.45;
    key.current!.intensity = 230 * lit; rim.current!.intensity = 22 * lit; glow.current!.visible = lit > 0; glow.current!.color.setRGB(2.6 * lit, 2.1 * lit, 1.45 * lit);
    openScissors(s, 0.42 - 0.4 * ss(2.4, 2.75, t) + 0.36 * ss(2.8, 3.1, t) - 0.36 * ss(3.2, 3.45, t));
    camera.position.set(0, 0, (narrow ? 5.4 : 4) - ss(0, 3, t) * 0.4 - ss(3.3, 5.2, t) * 2.1);
  });
  return (<><group ref={pg}><primitive object={p} /></group><group ref={sg} position={[0, 0.15, 0.4]}><primitive object={s} /></group><pointLight ref={beam} color="#ffe3b8" distance={2.6} intensity={0} /><StudioLight intensity={0.55} front />
    <group position={[0, -1.35, -2.6]}>
      <group ref={room}><primitive object={c} scale={1.75} /></group>
      <mesh rotation-x={-Math.PI / 2}><circleGeometry args={[9, 48]} /><meshStandardMaterial color="#0b0b0d" roughness={0.34} metalness={0.5} /></mesh>
      <mesh position={[0, 1.75, -1.7]}><torusGeometry args={[1.35, 0.022, 12, 96]} /><meshBasicMaterial ref={glow} color="#000" toneMapped={false} /></mesh>
      <pointLight ref={rim} position={[0, 1.8, -1.3]} color="#ffd9a0" intensity={0} distance={6} />
      <spotLight ref={key} position={[2.6, 4.6, 2.6]} angle={0.55} penumbra={0.9} color="#fff1de" intensity={0} />
    </group></>);
}
export default function IntroScene() { return <Canvas dpr={[1, 1.5]} camera={{ fov: 40, position: [0, 0, 4] }}><Scene /></Canvas>; }
