"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useBag } from "@/lib/store";
/** Empties the bag once per paid order, so looking at an old order later does not wipe a new bag. */
export function ClearBag({ order }: { order: string }) {
  useEffect(() => { void (async () => { const k = `vanta-cleared-${order}`; if (localStorage.getItem(k)) return; await useBag.persist.rehydrate(); useBag.getState().clear(); localStorage.setItem(k, "1"); })(); }, [order]);
  return null;
}
export function RefreshWhilePending() {
  const router = useRouter();
  useEffect(() => { let n = 0; const t = setInterval(() => { if (++n > 10) clearInterval(t); else router.refresh(); }, 4000); return () => clearInterval(t); }, [router]);
  return null;
}
