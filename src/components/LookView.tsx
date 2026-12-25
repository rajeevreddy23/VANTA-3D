"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { styleImage } from "@/data/styles";
import { usePhone, useSeen, useWebGL } from "@/lib/hooks";
import type { Pose, ViewerProps } from "@/three/Viewer";
const Viewer = dynamic(() => import("@/three/Viewer"), { ssr: false });
/** The live head. A still sits underneath until it is ready, and stays if the device has no 3D. */
export function LookView({ yaw = 26, className, alt, paused, ...p }: Omit<ViewerProps, "pose" | "active"> & { yaw?: number; paused?: boolean; className?: string; alt: string }) {
  const gl = useWebGL(), phone = usePhone(), { ref, seen, visible } = useSeen<HTMLDivElement>(), [ready, setReady] = useState(false), [view, setView] = useState(0);
  const pose = useRef<Pose>({ yaw, pitch: 2, zoom: 1 }), views = ["front", "side", "back"] as const, sx = useRef(0);
  const { onReady } = p, up = useCallback(() => { setTimeout(() => setReady(true), 120); onReady?.(); }, [onReady]);
  const still = gl === false;
  return (
    <div ref={ref} role="img" aria-label={still ? alt.replace(/ Drag.*$/, "") : alt} className={`relative ${still ? "touch-pan-y select-none" : ""} ${className ?? ""}`} onPointerDown={still ? (e) => { sx.current = e.clientX; } : undefined} onPointerUp={still ? (e) => { const d = e.clientX - sx.current; if (Math.abs(d) > 30) setView((v) => (v + (d < 0 ? 1 : 2)) % 3); } : undefined}>
      {p.slug && <Image src={styleImage(p.slug, views[view])} alt="" draggable={false} fill priority sizes="(max-width: 768px) 100vw, 60vw" className={`object-contain object-bottom transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} style={{ transform: p.shift ? `translateX(${p.shift * 100}%)` : undefined }} />}
      {gl && seen && <div className={`absolute inset-0 transition-opacity duration-500 ${ready ? "" : "opacity-0"}`}><Viewer {...p} pose={pose} active={visible && !paused} onReady={up} quality={phone ? "low" : "high"} /></div>}
      {still && <p className="pointer-events-none absolute inset-x-0 bottom-12 text-center lg:bottom-3 text-[0.95rem]"><span className="rounded-[3px] bg-ink/75 px-3 py-1.5">Drag sideways for front, side and back</span></p>}
    </div>
  );
}
