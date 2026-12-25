"use client";
import { Environment, Lightformer } from "@react-three/drei";

/** Softboxes for reflections. Drawn in code, so there is no HDR file to download. */
export function StudioLight({ intensity = 1, front }: { intensity?: number; front?: boolean }) {
  return (
    <Environment resolution={128} frames={1} environmentIntensity={intensity}>
      <color attach="background" args={["#050506"]} />
      <Lightformer form="rect" intensity={3.2} color="#fff0dc" position={[4, 3, 3]} scale={[3, 5, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={2.4} color="#cdd8ea" position={[-5, 2, -2]} scale={[2, 6, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.1} color="#ffffff" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[6, 1.2, 1]} />
      <Lightformer form="rect" intensity={0.5} color="#d9b98a" position={[0, -3, 5]} scale={[8, 1, 1]} target={[0, 0, 0]} />
      {/* Strips behind the camera, for flat steel that faces it. */}
      {front && [-3.4, -1.1, 1.6, 4].map((x, i) => <Lightformer key={x} form="rect" intensity={[2.2, 5, 3, 4][i]} color={i % 2 ? "#fff3e2" : "#dbe4f2"} position={[x, 0.5, 7]} scale={[[0.9, 0.5, 1.2, 0.6][i], 9, 1]} target={[0, 0, 0]} />)}
    </Environment>
  );
}
