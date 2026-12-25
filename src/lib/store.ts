"use client";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { send } from "./api";

export type Me = { name: string; email: string; phone: string; role: "customer" | "barber" | "admin"; points: number; favourite: string | null };
type Account = {
  ready: boolean; user: Me | null; saved: string[]; wishlist: string[];
  load: () => Promise<void>;
  toggle: (kind: "style" | "product" | "barber", id: string) => Promise<"on" | "off" | "login" | "error">;
};
export const useAccount = create<Account>((set, get) => ({
  ready: false, user: null, saved: [], wishlist: [],
  load: async () => {
    try { const r = await fetch("/api/me"); set({ ...(r.ok ? await r.json() : { user: null }), ready: true }); } catch { set({ ready: true }); }
  },
  toggle: async (kind, id) => {
    // Someone can tap before we know who they are.
    if (!get().ready) await get().load();
    const s = get();
    if (!s.user) return "login";
    const on = kind === "barber" ? s.user.favourite !== id : !(kind === "style" ? s.saved : s.wishlist).includes(id);
    const flip = (l: string[]) => (on ? [...l, id] : l.filter((x) => x !== id));
    set(kind === "barber" ? { user: { ...s.user, favourite: on ? id : null } } : kind === "style" ? { saved: flip(s.saved) } : { wishlist: flip(s.wishlist) });
    const r = await send("/api/saved", { kind, id, on });
    if (r.ok) return on ? "on" : "off";
    set({ user: s.user, saved: s.saved, wishlist: s.wishlist });
    return r.status === 401 ? "login" : "error";
  },
}));

export type Line = { id: string; name: string; price: number; qty: number };
type Bag = { lines: Line[]; add: (l: Omit<Line, "qty">, qty: number) => void; setQty: (id: string, qty: number) => void; clear: () => void };
export const useBag = create<Bag>()(persist((set) => ({
  lines: [],
  add: (l, qty) => set((s) => ({ lines: s.lines.some((x) => x.id === l.id) ? s.lines.map((x) => (x.id === l.id ? { ...x, ...l, qty: Math.min(10, x.qty + qty) } : x)) : [...s.lines, { ...l, qty }] })),
  setQty: (id, qty) => set((s) => ({ lines: qty < 1 ? s.lines.filter((x) => x.id !== id) : s.lines.map((x) => (x.id === id ? { ...x, qty: Math.min(10, qty) } : x)) })),
  clear: () => set({ lines: [] }),
}), { name: "vanta-bag", storage: createJSONStorage(() => localStorage), skipHydration: true }));

type Toast = { text: string; href?: string; action?: string } | null;
export const useToast = create<{ toast: Toast; say: (t: NonNullable<Toast>) => void; hide: () => void }>((set) => ({ toast: null, say: (toast) => set({ toast }), hide: () => set({ toast: null }) }));
