import { settle, stripe } from "@/server/shop";
export async function POST(req: Request) {
  const s = stripe(), secret = process.env.STRIPE_WEBHOOK_SECRET, sig = req.headers.get("stripe-signature");
  if (!s || !secret || !sig) return new Response("Not configured", { status: 503 });
  let event;
  try { event = s.webhooks.constructEvent(await req.text(), sig, secret); } catch { return new Response("Bad signature", { status: 400 }); }
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.expired") await settle(event.data.object.id);
  return new Response("ok");
}
