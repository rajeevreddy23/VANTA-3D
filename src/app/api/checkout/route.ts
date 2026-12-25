import { z } from "zod";
import { currentUser } from "@/server/auth";
import { email, post, text, reply } from "@/server/http";
import { startCheckout, stripe } from "@/server/shop";
export async function GET() { return reply({ available: !!stripe() }); }
export const POST = post(z.object({
  items: z.array(z.object({ id: z.string().max(60), qty: z.number().int().min(1).max(10) })).min(1, "Your bag is empty.").max(20),
  name: text(80, "Your name"), email, street: text(120, "Street address"), city: text(80, "City"),
  state: z.string().trim().regex(/^[A-Za-z]{2}$/, "Use the two-letter state code."), zip: z.string().trim().regex(/^\d{5}(-\d{4})?$/, "Enter a valid ZIP code."),
}), async (d, req) => startCheckout({ items: d.items, name: d.name, email: d.email, address: { street: d.street, city: d.city, state: d.state.toUpperCase(), zip: d.zip } }, (await currentUser())?.id ?? null, process.env.SITE_URL || new URL(req.headers.get("origin")!).origin));
