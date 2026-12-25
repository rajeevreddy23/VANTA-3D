"use client";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReduced, useWebGL } from "@/lib/hooks";
const Scene = dynamic(() => import("@/three/IntroScene"), { ssr: false });
/** About five seconds, once per visit, skippable at any moment. */
export function Intro({ onDone }: { onDone: () => void }) {
  const [on, setOn] = useState(true), [never, setNever] = useState(false), gl = useWebGL(), reduced = useReduced(), done = useRef(onDone), skip = useRef<HTMLButtonElement>(null);
  const end = useCallback(() => { setOn(false); document.documentElement.style.overflow = ""; try { sessionStorage.setItem("vanta-intro", "1"); } catch {} done.current(); }, []);
  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem("vanta-intro"); } catch {}
    if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) { setNever(true); end(); return; }
    document.documentElement.style.overflow = "hidden"; skip.current?.focus({ preventScroll: true });
    const t = setTimeout(end, 5000), k = (e: KeyboardEvent) => e.key === "Escape" && end();
    addEventListener("keydown", k);
    return () => { clearTimeout(t); removeEventListener("keydown", k); document.documentElement.style.overflow = ""; };
  }, [end]);
  if (never) return null;
  return (
    <AnimatePresence>
      {on && !reduced && (
        <motion.div className="fixed inset-0 z-[60] bg-ink" exit={{ opacity: 0, scale: 1.12 }} transition={{ duration: 0.9, ease: [0.6, 0, 0.2, 1] }}>
          {gl ? <Scene /> : <div aria-hidden className="grid h-full place-items-center"><span className="pole h-[45vh] w-12 rounded-[3px]" /></div>}
          <motion.p aria-hidden className="mark metal metal-text pointer-events-none absolute inset-x-0 bottom-[14vh] pl-[0.28em] text-center text-[clamp(2.4rem,10vw,7rem)] leading-none" initial={{ opacity: 0, backgroundPosition: "130% 0" }} animate={{ opacity: 1, backgroundPosition: "0% 0" }} transition={{ delay: 1.2, duration: 2.2, ease: [0.16, 1, 0.3, 1] }} exit={{ opacity: 0 }}>VANTA</motion.p>
          <button ref={skip} type="button" onClick={end} className="btn btn-line btn-sm absolute right-5 top-5">Skip intro</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
