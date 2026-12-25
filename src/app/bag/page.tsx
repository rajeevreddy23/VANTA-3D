import type { Metadata } from "next";
import { Suspense } from "react";
import { BagView } from "@/components/BagView";
import { products, stripe } from "@/server/shop";
export const metadata: Metadata = { title: "Bag", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function Page() { return <Suspense><BagView items={await products()} payable={!!stripe()} /></Suspense>; }
