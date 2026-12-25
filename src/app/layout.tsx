import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { Shell } from "@/components/Shell";
import { Footer } from "@/components/Footer";
import "./globals.css";

const mona = Mona_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-mona", display: "swap" });
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: { default: "VANTA Barber Studio", template: "%s | VANTA Barber Studio" },
  description: "Precision grooming in New York. Explore 26 haircuts in 3D, try them on, and book the barber who does them best.",
  openGraph: { siteName: "VANTA Barber Studio", type: "website", images: ["/gallery/bench.webp"] },
};
export const viewport: Viewport = { themeColor: "#070708", colorScheme: "dark" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={mona.variable}>
      <body>
        <noscript><style>{`[style*="opacity:0"],[style*="translateY"]{opacity:1!important;transform:none!important}`}</style></noscript>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-paper focus:px-4 focus:py-3 focus:text-ink">Skip to content</a>
        <Shell>{children}</Shell>
        <Footer />
      </body>
    </html>
  );
}
