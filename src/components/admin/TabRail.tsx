"use client";
import { useEffect, useRef, type ReactNode } from "react";
/** The row of tabs scrolls sideways on phones, so bring the open one into view. */
export function TabRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { const el = ref.current, on = el?.querySelector<HTMLElement>("[aria-current]"); if (el && on) el.scrollLeft += on.getBoundingClientRect().left - el.getBoundingClientRect().left - 20; }, []);
  return <nav ref={ref} aria-label="Admin" className="rail mt-6 gap-2 lg:flex-wrap">{children}</nav>;
}
