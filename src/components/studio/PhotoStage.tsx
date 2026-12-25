"use client";
import dynamic from "next/dynamic";
import { useRef, type RefObject } from "react";
import type { BeardId } from "@/data/styles";
import { fitFrom, type Marks, type Nudge, type Photo } from "./fit";
const Overlay = dynamic(() => import("@/three/Viewer").then((m) => m.Overlay), { ssr: false });
const NAMES = { left: "Left eye", right: "Right eye", chin: "Chin" } as const;
const hold = (v: number) => Math.min(1, Math.max(0, v));
export function PhotoStage({ photo, marks, setMarks, nudge, editing, canvasRef, onReady, ...look }: { photo: Photo; marks: Marks; setMarks: (m: Marks) => void; nudge: Nudge; editing: boolean; canvasRef: RefObject<HTMLCanvasElement | null>; onReady: () => void; slug: string; beard: BeardId; colour: string; length: number; light: number; quality?: "high" | "low" }) {
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="absolute inset-0">
      {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing to optimise */}
      <img src={photo.url} alt="Your photo" className="absolute inset-0 size-full select-none" draggable={false} />
      <div aria-hidden className="absolute inset-0"><Overlay {...look} fit={fitFrom(marks, photo.w, photo.h, nudge)} canvasRef={canvasRef} onReady={onReady} /></div>
      {editing && (Object.keys(NAMES) as (keyof Marks)[]).map((k) => (
        <button key={k} type="button" aria-label={`${NAMES[k]} marker. Use the arrow keys to move it.`} className="absolute grid size-12 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center active:cursor-grabbing" style={{ left: `${marks[k].x * 100}%`, top: `${marks[k].y * 100}%` }}
          onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const r = box.current!.getBoundingClientRect(); setMarks({ ...marks, [k]: { x: hold((e.clientX - r.left) / r.width), y: hold((e.clientY - r.top) / r.height) } }); }}
          onKeyDown={(e) => { const d = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key]; if (!d) return; e.preventDefault(); const s = e.shiftKey ? 0.02 : 0.004; setMarks({ ...marks, [k]: { x: hold(marks[k].x + d[0] * s), y: hold(marks[k].y + d[1] * s) } }); }}>
          <span className="size-6 rounded-full border-2 border-paper bg-gold/40 shadow-[0_0_0_1px_#000]" /><span className="absolute top-[85%] whitespace-nowrap bg-ink/80 px-1.5 text-[0.85rem]">{NAMES[k]}</span>
        </button>
      ))}
    </div>
  );
}
