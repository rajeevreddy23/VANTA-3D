import type { Metadata } from "next";
import { FaceGuide } from "@/components/FaceGuide";
export const metadata: Metadata = { title: "Face shape guide", description: "Find the cuts and beards that suit your face shape and hair type." };
export default function Page() { return <FaceGuide />; }
