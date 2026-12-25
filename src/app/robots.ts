import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/account", "/booking/", "/order/", "/login"] }, sitemap: `${process.env.SITE_URL || "http://localhost:3000"}/sitemap.xml` }; }
