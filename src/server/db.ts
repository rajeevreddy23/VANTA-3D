import "server-only";
import { SCHEMA } from "./schema";
import { seed } from "./seed";

export type Q = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>;
export type Db = { q: Q; tx: <R>(fn: (q: Q) => Promise<R>) => Promise<R> };

async function connect(): Promise<Db> {
  if (process.env.DATABASE_URL) {
    const { Pool, types } = await import("pg");
    types.setTypeParser(1082, (v) => v); // keep dates as YYYY-MM-DD
    types.setTypeParser(20, Number);
    const local = /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL);
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, ssl: local ? undefined : { rejectUnauthorized: process.env.DATABASE_SSL_STRICT === "1" } });
    const q: Q = async (sql, params) => (await pool.query(sql, params as never[])).rows as never;
    return {
      q,
      async tx(fn) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const r = await fn(async (sql, params) => (await c.query(sql, params as never[])).rows as never);
          await c.query("commit");
          return r;
        } catch (e) {
          await c.query("rollback");
          throw e;
        } finally {
          c.release();
        }
      },
    };
  }
  if (process.env.VERCEL) throw new Error("Set DATABASE_URL: the local database cannot keep data on Vercel.");
  const { PGlite } = await import("@electric-sql/pglite");
  const fs = await import("node:fs");
  const dir = process.env.PGLITE_DIR || ".data/db";
  fs.mkdirSync(dir, { recursive: true });
  const pg = await PGlite.create(dir, { parsers: { 1082: (v: string) => v, 20: (v: string) => Number(v) } });
  return {
    q: async (sql, params) => (await pg.query(sql, params as never[])).rows as never,
    tx: (fn) => pg.transaction((t) => fn(async (sql, params) => (await t.query(sql, params as never[])).rows as never)) as never,
  };
}

const g = globalThis as unknown as { __vanta?: Promise<Db> };
export function db(): Promise<Db> {
  g.__vanta ??= (async () => {
    const d = await connect();
    for (const s of SCHEMA.split(";\n")) if (s.trim()) await d.q(s);
    await seed(d, !process.env.DATABASE_URL);
    return d;
  })().catch((e) => {
    g.__vanta = undefined;
    throw e;
  });
  return g.__vanta;
}
export const q: Q = async (sql, params) => (await db()).q(sql, params);
export const isUnique = (e: unknown) => (e as { code?: string })?.code === "23505";
