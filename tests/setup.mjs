// Lets the tests load the real server code in plain Node: "@/" paths, and an in-memory cookie jar for next/headers.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
process.env.PGLITE_DIR = mkdtempSync(path.join(tmpdir(), "vanta-test-"));
process.env.ADMIN_EMAIL = "owner@example.test"; process.env.ADMIN_PASSWORD = "test-only-password";
for (const k of ["DATABASE_URL", "STRIPE_SECRET_KEY", "RESEND_API_KEY", "AI_PREVIEW_URL", "SUPABASE_URL"]) delete process.env[k];
globalThis.__jar = new Map();
const fake = "data:text/javascript," + encodeURIComponent(`export const cookies=async()=>({get:(k)=>globalThis.__jar.has(k)?{value:globalThis.__jar.get(k)}:undefined,set:(k,v)=>globalThis.__jar.set(k,v),delete:(k)=>globalThis.__jar.delete(k)})`);
registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "next/headers") return { url: fake, shortCircuit: true };
    if (spec === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    let p = spec.startsWith("@/") ? path.resolve("src", spec.slice(2)) : spec.startsWith("./") && ctx.parentURL?.includes("/src/") ? path.resolve(path.dirname(decodeURIComponent(new URL(ctx.parentURL).pathname).replace(/^\/(\w:)/, "$1")), spec) : null;
    if (p) for (const e of ["", ".ts", ".tsx"]) if (/\.\w+$/.test(p + e) && existsSync(p + e)) return next(pathToFileURL(p + e).href, ctx);
    return next(spec, ctx);
  },
});
