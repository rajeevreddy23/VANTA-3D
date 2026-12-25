import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import Stripe from "stripe";
import { db, q } from "./db";
import { Fail } from "./http";
import { sendMail } from "./mail";
import { money } from "@/data/studio";

export type Product = { id: string; name: string; category: string; line: string; description: string; how: string; size: string; form: string; tint: string; price_cents: number; stock: number; active: boolean; image: string | null };
export type Order = { id: string; ref: string; email: string; name: string; address: Record<string, string>; status: string; subtotal_cents: number; shipping_cents: number; total_cents: number; view_token: string; stripe_session: string | null; created_at: string; items: { name: string; qty: number; price_cents: number; product_id: string }[] };
export const products = () => q<Product>("select * from products where active order by sort,name");
export const product = async (id: string) => (await q<Product>("select * from products where id=$1 and active", [id]))[0] ?? null;

/** Only test keys are accepted. Without one the shop says that payment is not set up. */
export function stripe() {
  const k = process.env.STRIPE_SECRET_KEY;
  return k?.startsWith("sk_test_") ? new Stripe(k) : null;
}
const FREE_FROM = 7500, SHIPPING = 600;
export const shippingFor = (subtotal: number) => (subtotal >= FREE_FROM ? 0 : SHIPPING);
const ORDER = "select o.*, coalesce((select json_agg(json_build_object('name',i.name,'qty',i.qty,'price_cents',i.price_cents,'product_id',i.product_id)) from order_items i where i.order_id=o.id),'[]') items from orders o";
export const ordersOf = (userId: string) => q<Order>(`${ORDER} where o.user_id=$1 and o.status<>'cancelled' order by o.created_at desc`, [userId]);
export const allOrders = () => q<Order>(`${ORDER} order by o.created_at desc limit 200`);

export async function startCheckout(input: { items: { id: string; qty: number }[]; name: string; email: string; address: Record<string, string> }, userId: string | null, site: string) {
  const s = stripe();
  if (!s) throw new Fail("Payment is not set up on this site yet, so no order was placed and nothing was charged.", 503);
  await releaseStale();
  const want = new Map<string, number>();
  for (const i of input.items) want.set(i.id, (want.get(i.id) ?? 0) + i.qty);
  const order = await (await db()).tx(async (t) => {
    const lines: { id: string; name: string; price: number; qty: number }[] = [];
    // Stock is held as the order is made, so two people cannot pay for the last jar.
    for (const [id, qty] of [...want].sort()) {
      const [p] = await t<{ name: string; price_cents: number }>("update products set stock=stock-$1 where id=$2 and active and stock>=$1 returning name,price_cents", [qty, id]);
      if (!p) throw new Fail("Something in your bag is out of stock. Lower the quantity and try again.", 409);
      lines.push({ id, name: p.name, price: p.price_cents, qty });
    }
    const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0), shipping = shippingFor(subtotal);
    const ref = "ORD-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[randomInt(31)]).join("");
    const [o] = await t<{ id: string; view_token: string }>("insert into orders (ref,user_id,email,name,address,subtotal_cents,shipping_cents,total_cents,view_token) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id,view_token", [ref, userId, input.email.toLowerCase(), input.name, JSON.stringify(input.address), subtotal, shipping, subtotal + shipping, randomBytes(18).toString("base64url")]);
    for (const l of lines) await t("insert into order_items values ($1,$2,$3,$4,$5)", [o.id, l.id, l.name, l.price, l.qty]);
    return { ...o, ref, lines, shipping };
  });
  try {
    const session = await s.checkout.sessions.create({
      mode: "payment", customer_email: input.email, client_reference_id: order.id, expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      line_items: [...order.lines.map((l) => ({ quantity: l.qty, price_data: { currency: "usd", unit_amount: l.price, product_data: { name: l.name } } })), ...(order.shipping ? [{ quantity: 1, price_data: { currency: "usd", unit_amount: order.shipping, product_data: { name: "Shipping" } } }] : [])],
      success_url: `${site}/order/${order.ref}?key=${order.view_token}`, cancel_url: `${site}/bag?cancelled=1`,
    });
    await q("update orders set stripe_session=$1 where id=$2", [session.id, order.id]);
    return { url: session.url };
  } catch (e) {
    console.error("Stripe checkout failed", e);
    await cancelOrder(order.id);
    throw new Fail("Stripe did not accept the checkout, so nothing was charged. Try again in a moment.", 502);
  }
}
async function cancelOrder(id: string) {
  await (await db()).tx(async (t) => {
    const [o] = await t("update orders set status='cancelled' where id=$1 and status='awaiting payment' returning id", [id]);
    if (o) await t("update products p set stock=p.stock+i.qty from order_items i where i.order_id=$1 and i.product_id=p.id", [id]);
  });
}
/** Asks Stripe what really happened. An order is only marked paid on Stripe's word. */
export async function settle(sessionId: string) {
  const s = stripe();
  if (!s) return;
  const x = await s.checkout.sessions.retrieve(sessionId);
  if (x.payment_status === "paid") {
    const [o] = await q<{ ref: string; email: string; name: string; total_cents: number }>("update orders set status='paid' where stripe_session=$1 and status='awaiting payment' returning ref,email,name,total_cents", [sessionId]);
    if (o) await sendMail(o.email, `Order ${o.ref} received`, `${o.name}, thank you. We have your payment of ${money(o.total_cents)} and will write again when the parcel leaves.`);
  } else if (x.status === "expired") {
    const [o] = await q<{ id: string }>("select id from orders where stripe_session=$1", [sessionId]);
    if (o) await cancelOrder(o.id);
  }
}
async function releaseStale() {
  for (const o of await q<{ id: string; stripe_session: string | null }>("select id,stripe_session from orders where status='awaiting payment' and created_at < now() - interval '35 minutes' limit 20")) {
    if (!o.stripe_session) await cancelOrder(o.id);
    else await settle(o.stripe_session).catch((e) => console.error("Could not check an old order", e));
  }
}
export async function findOrder(ref: string, token: string) {
  const get = async () => (await q<Order>(`${ORDER} where o.ref=$1 and o.view_token=$2`, [ref, token]))[0] ?? null;
  const o = await get();
  if (o?.status === "awaiting payment" && o.stripe_session) { await settle(o.stripe_session).catch((e) => console.error("Could not check the payment", e)); return get(); }
  return o;
}
