"use client";
import { motion, useMotionValue, useSpring } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, type ComponentProps, type ReactNode } from "react";
import { usePhone, useReduced } from "@/lib/hooks";
import { useAccount, useToast } from "@/lib/store";

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(" ");
type Look = { main?: boolean; small?: boolean };
const looks = ({ main, small }: Look, extra?: string) => cx("btn", main ? "btn-main metal" : "btn-line", small && "btn-sm", extra);
/** Leans toward the pointer. Mouse only. */
function Magnet({ children }: { children: ReactNode }) {
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 }), y = useSpring(useMotionValue(0), { stiffness: 220, damping: 16 });
  const off = useReduced(), phone = usePhone();
  return (
    <motion.span className="inline-flex max-sm:w-full [&>*]:max-sm:w-full" style={{ x, y }}
      onPointerMove={(e) => { if (off || phone) return; const r = e.currentTarget.getBoundingClientRect(); x.set((e.clientX - r.left - r.width / 2) * 0.22); y.set((e.clientY - r.top - r.height / 2) * 0.3); }}
      onPointerLeave={() => { x.set(0); y.set(0); }}>{children}</motion.span>
  );
}
export function ButtonLink({ main, small, className, ...p }: ComponentProps<typeof Link> & Look) {
  const a = <Link {...p} className={looks({ main, small }, className)} />;
  return main && !small ? <Magnet>{a}</Magnet> : a;
}
export function Button({ main, small, busy, className, children, disabled, ...p }: ComponentProps<"button"> & Look & { busy?: boolean }) {
  return <button type="button" {...p} disabled={disabled || busy} aria-busy={busy || undefined} className={looks({ main, small }, className)}>{busy && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}{children}</button>;
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-8% 0px" }} transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}>{children}</motion.div>;
}
/** Lines rise out of a mask, one after the other. */
export function Lines({ lines, className, as = "h2", start = true }: { lines: string[]; className?: string; as?: "h1" | "h2"; start?: boolean }) {
  const T = as;
  return (
    <T className={className} aria-label={lines.join(" ")}>
      {lines.map((l, i) => (
        // The mask is what is watched: the line inside starts clipped, so it would never count as in view.
        <motion.span key={l} aria-hidden className="-mb-[0.12em] block overflow-hidden pb-[0.12em]" initial="down" {...(as === "h1" ? { animate: start ? "up" : "down" } : { whileInView: "up", viewport: { once: true } })}>
          <motion.span className="block" variants={{ down: { y: "115%" }, up: { y: 0 } }} transition={{ duration: 1.1, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}>{l}</motion.span>
        </motion.span>
      ))}
    </T>
  );
}

export function Field({ label, error, hint, area, ...p }: { label: string; error?: string; hint?: string; area?: boolean } & ComponentProps<"input">) {
  const id = useId(), d = error || hint ? `${id}-d` : undefined;
  const shared = { id, "aria-invalid": !!error, "aria-describedby": d, className: "field" };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.95rem] text-silver">{label}</label>
      {area ? <textarea rows={3} {...(p as ComponentProps<"textarea">)} {...shared} /> : <input {...p} {...shared} />}
      {d && <p id={d} role={error ? "alert" : undefined} className={cx("mt-1.5 text-[0.95rem]", error ? "text-rust" : "text-ash")}>{error ?? hint}</p>}
    </div>
  );
}
export function Notice({ children, bad }: { children: ReactNode; bad?: boolean }) {
  return <p role={bad ? "alert" : "status"} className={cx("rounded-[3px] border px-4 py-3", bad ? "border-rust/50 text-rust" : "border-gold/40 text-bone")}>{children}</p>;
}

export function Heart({ kind, id, name, className, withText }: { kind: "style" | "product" | "barber"; id: string; name: string; className?: string; withText?: boolean }) {
  const { user, saved, wishlist, toggle } = useAccount(), say = useToast((s) => s.say), router = useRouter();
  const on = kind === "style" ? saved.includes(id) : kind === "product" ? wishlist.includes(id) : user?.favourite === id;
  const to = kind === "style" ? "your saved styles" : kind === "product" ? "your wishlist" : "your account as favourite barber";
  return (
    <button type="button" aria-pressed={on} aria-label={`${on ? "Remove" : "Save"} ${name}`} className={cx("inline-flex min-h-11 min-w-11 items-center justify-center gap-2.5 transition-colors hover:text-gold", on && "text-gold", className)}
      onClick={async (e) => {
        e.preventDefault(); e.stopPropagation();
        const r = await toggle(kind, id);
        if (r === "login") router.push(`/login?next=${encodeURIComponent(location.pathname)}`);
        else say(r === "error" ? { text: "That could not be saved. Try again." } : { text: r === "on" ? `${name} added to ${to}.` : `${name} removed.`, ...(r === "on" ? { href: "/account", action: "View" } : {}) });
      }}>
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M12 20.3 4.6 13a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.4.5.4-.5a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7Z" /></svg>
      {withText && <span>{on ? "Saved" : kind === "barber" ? "Make favourite" : "Save"}</span>}
    </button>
  );
}
export function Stars({ value }: { value: number }) {
  return <span role="img" aria-label={`${value} out of 5`} className="relative inline-block text-[1.05em] leading-none tracking-[0.12em] text-iron"><span aria-hidden>★★★★★</span><span aria-hidden className="absolute inset-0 overflow-hidden whitespace-nowrap text-gold" style={{ width: `${value * 20}%` }}>★★★★★</span></span>;
}
