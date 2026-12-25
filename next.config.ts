import type { NextConfig } from "next";
import path from "node:path";
const config: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  turbopack: { root: path.resolve(".") },
};
export default config;
