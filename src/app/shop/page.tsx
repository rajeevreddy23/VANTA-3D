import type { Metadata } from "next";
import { ShopGrid } from "@/components/ShopBits";
import { products } from "@/server/shop";
export const metadata: Metadata = { title: "Shop", description: "The products we use in the chair, in US dollars." };
export const dynamic = "force-dynamic";
export default async function Page() { return <ShopGrid items={await products()} />; }
