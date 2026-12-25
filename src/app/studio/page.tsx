import type { Metadata } from "next";
import { Suspense } from "react";
import { Studio } from "@/components/studio/Studio";
export const metadata: Metadata = { title: "Transformation studio", description: "Try 26 cuts in 3D, on a sample model or over your own photo." };
// Rendered per request, so the choice in the address is in the first HTML and the page does not jump.
export const dynamic = "force-dynamic";
export default function Page() { return <Suspense><Studio /></Suspense>; }
