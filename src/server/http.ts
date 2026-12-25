import "server-only";
import { z } from "zod";
import { currentUser, type Role, type User } from "./auth";
import { BookingError } from "./booking";

export class Fail extends Error {
  status: number;
  fields?: Record<string, string>;
  constructor(message: string, status = 400, fields?: Record<string, string>) { super(message); this.status = status; this.fields = fields; }
}
export const reply = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });

/** Forms may only be posted from our own pages. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? new URL(req.url).host;
  if (!origin || new URL(origin).host !== host) throw new Fail("This request did not come from the site.", 403);
}
export function failure(e: unknown) {
  if (e instanceof Fail) return reply({ error: e.message, fields: e.fields }, e.status);
  if (e instanceof BookingError) return reply({ error: e.message }, 409);
  console.error(e);
  return reply({ error: "Something went wrong on our side. Try again in a moment." }, 500);
}
export async function parse<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  const body = await req.json().catch(() => null);
  const r = schema.safeParse(body);
  if (r.success) return r.data;
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) fields[i.path.join(".") || "form"] ??= i.message;
  throw new Fail(Object.values(fields)[0] ?? "Check the form and try again.", 422, fields);
}
/** POST handler with origin check, validation and plain error messages. */
export function post<S extends z.ZodType, C = unknown>(schema: S, fn: (data: z.infer<S>, req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C) => {
    try {
      sameOrigin(req);
      return reply((await fn(await parse(req, schema), req, ctx)) ?? { ok: true });
    } catch (e) { return failure(e); }
  };
}
export async function need(...roles: Role[]): Promise<User> {
  const u = await currentUser();
  if (!u) throw new Fail("Log in to continue.", 401);
  if (roles.length && !roles.includes(u.role)) throw new Fail("You do not have access to this.", 403);
  return u;
}
export const ip = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

export const text = (max: number, label: string) => z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
export const email = z.email("Enter a valid email address.").trim().max(200);
export const phone = z.string().trim().regex(/^[+()\d\s.-]{7,20}$/, "Enter a valid phone number.");
export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.");
