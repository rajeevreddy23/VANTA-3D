import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/Explorer";
export const metadata: Metadata = { title: "Hairstyles", description: "Fades, classics, modern cuts, long hair and curls, each one in 3D." };
// Rendered per request, so the choice in the address is in the first HTML and the page does not jump.
export const dynamic = "force-dynamic";
export default function Page() { return <Suspense><Explorer /></Suspense>; }
