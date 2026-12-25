"use client";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePhone, useReduced } from "@/lib/hooks";
import { useAccount, useBag, useToast } from "@/lib/store";
import { ButtonLink } from "./ui";

const NAV = [["/hairstyles", "Hairstyles"], ["/studio", "Try a look"], ["/services", "Services"], ["/barbers", "Barbers"], ["/gallery", "Gallery"], ["/shop", "Shop"]];
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), reduced = useReduced(), phone = usePhone(), lenis = useRef<Lenis | null>(null);
  const load = useAccount((s) => s.load), admin = path.startsWith("/admin");
  useEffect(() => { void load(); void useBag.persist.rehydrate(); }, [load]);
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    if (reduced || phone || admin) return;
    const l = new Lenis({ lerp: 0.11, anchors: true });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); l.destroy(); lenis.current = null; };
  }, [reduced, phone, admin]);
  useEffect(() => { if (!location.hash) lenis.current?.scrollTo(0, { immediate: true }); }, [path]);
  const { scrollYProgress } = useScroll(), bar = useSpring(scrollYProgress, { stiffness: 160, damping: 30 });
  return (
    <>
      {!admin && <motion.div aria-hidden className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-gold" style={{ scaleX: bar }} />}
      <Header path={path} pause={(on) => (on ? lenis.current?.stop() : lenis.current?.start())} />
      <main id="main" tabIndex={-1} className="min-h-[70svh] outline-none">{children}</main>
      <Toaster />
    </>
  );
}
function Header({ path, pause }: { path: string; pause: (on: boolean) => void }) {
  const [open, setOpen] = useState(false), [solid, setSolid] = useState(false), dialog = useRef<HTMLDialogElement>(null);
  const user = useAccount((s) => s.user), count = useBag((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  useEffect(() => { const f = () => setSolid(scrollY > 40); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { const d = dialog.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); document.documentElement.style.overflow = open ? "hidden" : ""; pause(open); }, [open, pause]);
  const staff = user && user.role !== "customer", account = user ? (staff ? ["/admin", "Admin"] : ["/account", "Account"]) : ["/login", "Log in"];
  const bag = <Link href="/bag" className="link-quiet inline-flex min-h-11 items-center" aria-label={`Bag, ${count} ${count === 1 ? "item" : "items"}`}>Bag{count > 0 && <span className="ml-1.5 text-gold">{count}</span>}</Link>;
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-500 ${solid ? "bg-ink/92 backdrop-blur-md" : ""}`}>
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Link href="/" aria-label="VANTA, home" className="mark metal metal-text text-xl">VANTA</Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[0.98rem] lg:flex">
          {NAV.map(([h, t]) => <Link key={h} href={h} aria-current={path.startsWith(h) ? "page" : undefined} className="link-quiet">{t}</Link>)}
        </nav>
        <div className="flex items-center gap-5 text-[0.98rem]">
          <Link href={account[0]} className="link-quiet hidden lg:inline">{account[1]}</Link>
          {bag}
          <ButtonLink href="/book" small main className="max-[22rem]:hidden">Book</ButtonLink>
          <button type="button" className="grid size-11 place-items-center lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><span aria-hidden className="block h-2.5 w-6 border-y-2 border-paper" /></button>
        </div>
      </div>
      <dialog ref={dialog} aria-label="Menu" onClose={() => setOpen(false)} className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto bg-ink p-0 text-paper">
        <div className="wrap flex h-[4.5rem] items-center justify-between"><span className="mark metal metal-text text-xl">VANTA</span><button type="button" aria-label="Close menu" className="grid size-11 place-items-center text-3xl leading-none" onClick={() => setOpen(false)}>×</button></div>
        <nav aria-label="Mobile" className="wrap flex flex-col gap-1 pb-10 pt-6">
          {[...NAV, ["/face-guide", "Face shape guide"], account].map(([h, t]) => <Link key={h} href={h} onClick={() => setOpen(false)} className="display py-2 text-[clamp(1.7rem,8.5vw,2.75rem)] active:text-gold">{t}</Link>)}
          <ButtonLink href="/book" main onClick={() => setOpen(false)} className="mt-6">Book your visit</ButtonLink>
        </nav>
      </dialog>
    </header>
  );
}
function Toaster() {
  const { toast, hide } = useToast();
  useEffect(() => { if (!toast) return; const t = setTimeout(hide, 4500); return () => clearTimeout(t); }, [toast, hide]);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-50 flex justify-center">
      <AnimatePresence>{toast && <motion.div key={toast.text} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} className="pointer-events-auto flex items-center gap-5 rounded-[3px] bg-paper px-5 py-3 text-ink">{toast.text}{toast.href && <Link href={toast.href} onClick={hide} className="link font-semibold">{toast.action}</Link>}</motion.div>}</AnimatePresence>
    </div>
  );
}
