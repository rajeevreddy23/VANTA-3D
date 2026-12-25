import type { Metadata } from "next";
import { GalleryWall } from "@/components/GalleryWall";
import { gallery } from "@/server/data";
export const metadata: Metadata = { title: "Gallery", description: "Fades, beards, classics and before-and-afters." };
export const dynamic = "force-dynamic";
export default async function Page() { return <GalleryWall shots={(await gallery()).map(({ id, title, category, image, before_image, style_slug, tall, kind }) => ({ id, title, category, image, before_image, style_slug, tall, kind }))} />; }
