"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
const media = (q: string) => (cb: () => void) => { const m = matchMedia(q); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };
export function useMedia(q: string) { return useSyncExternalStore(media(q), () => matchMedia(q).matches, () => false); }
export const useReduced = () => useMedia("(prefers-reduced-motion: reduce)");
export const usePhone = () => useMedia("(max-width: 767px), (pointer: coarse)");
let gl: boolean | undefined;
function hasGL() {
  if (gl === undefined) try { const c = document.createElement("canvas").getContext("webgl2"); gl = !!c; c?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { gl = false; }
  return gl;
}
/** null until we know, so the still image can stay up in the meantime. */
export function useWebGL() { return useSyncExternalStore<boolean | null>(() => () => {}, hasGL, () => null); }
export function useSeen<T extends Element>(margin = "200px") {
  const ref = useRef<T>(null), [seen, setSeen] = useState(false), [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const o = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); if (e.isIntersecting) setSeen(true); }, { rootMargin: margin });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [margin]);
  return { ref, seen, visible };
}
