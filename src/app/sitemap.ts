import type { MetadataRoute } from "next";
import { STYLES } from "@/data/styles";
export default function sitemap(): MetadataRoute.Sitemap { const b = process.env.SITE_URL || "http://localhost:3000"; return ["", "/hairstyles", "/studio", "/face-guide", "/services", "/barbers", "/gallery", "/shop", "/book", ...STYLES.map((s) => `/hairstyles/${s.slug}`)].map((p) => ({ url: b + p })); }
