import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StyleDetail } from "@/components/StyleDetail";
import { STYLES, styleBySlug, styleImage } from "@/data/styles";
type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => STYLES.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = styleBySlug((await params).slug);
  return s ? { title: s.name, description: s.description, openGraph: { images: [styleImage(s.slug)] } } : {};
}
export default async function Page({ params }: P) {
  const s = styleBySlug((await params).slug);
  if (!s) notFound();
  return <StyleDetail slug={s.slug} />;
}
