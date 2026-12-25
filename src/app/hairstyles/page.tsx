import type { Metadata } from "next";
import { Suspense } from "react";
import { Explorer } from "@/components/Explorer";
export const metadata: Metadata = { title: "Hairstyles", description: "Fades, classics, modern cuts, long hair and curls, each one in 3D." };
export default function Page() { return <Suspense><Explorer /></Suspense>; }
