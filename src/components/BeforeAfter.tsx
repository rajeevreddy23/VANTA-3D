"use client";
import { useId, useState, type ReactNode } from "react";
/** Two layers and one handle. The handle is a real range input, so keys and screen readers work. */
export function BeforeAfter({ before, after, className, labels = ["Before", "After"], ratio }: { before: ReactNode; after: ReactNode; className?: string; labels?: [string, string]; ratio?: number }) {
  const [v, set] = useState(50), id = useId();
  return (
    <div className={`select-none ${className?.includes("absolute") ? "" : "relative"} overflow-hidden ${className ?? ""}`} style={ratio ? { aspectRatio: ratio } : undefined}>
      <div className="absolute inset-0">{after}</div>
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>{before}</div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-paper" style={{ left: `${v}%` }}><span className="metal absolute left-1/2 top-1/2 grid size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-ink"><svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 7-5 5 5 5M15 7l5 5-5 5" /></svg></span></div>
      <span aria-hidden className="pointer-events-none absolute bottom-3 left-3 bg-ink/80 px-2.5 py-1 text-[0.95rem] text-paper">{labels[0]}</span><span aria-hidden className="pointer-events-none absolute bottom-3 right-3 bg-ink/80 px-2.5 py-1 text-[0.95rem] text-paper">{labels[1]}</span>
      <label htmlFor={id} className="sr-only">Compare {labels[0].toLowerCase()} and {labels[1].toLowerCase()}</label>
      <input id={id} type="range" min={0} max={100} value={v} onChange={(e) => set(+e.target.value)} className="absolute inset-0 !h-full cursor-ew-resize opacity-0" style={{ touchAction: "pan-y" }} />
    </div>
  );
}
