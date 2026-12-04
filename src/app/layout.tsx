import type { Metadata, Viewport } from "next";
import { Montserrat, Orbitron } from "next/font/google";
import { site } from "@/content/torneo";
import "./globals.css";

const orbitron = Orbitron({ subsets: ["latin"], weight: ["500", "600", "700", "800", "900"], variable: "--font-orbitron", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

const ogImage = { url: site.ogImage, width: 1200, height: 630, alt: site.ogImageAlt, type: "image/jpeg" };

// Íconos: src/app/icon.png y apple-icon.png (logo original reescalado), por convención de archivos.
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: `%s · ${site.name}` },
  description: site.description,
  keywords: site.keywords,
  authors: [{ name: "Fadex Labs" }],
  creator: "Fadex Labs",
  publisher: "Fadex Labs",
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
  openGraph: {
    title: site.title,
    description: site.description,
    url: "/",
    siteName: site.name,
    locale: "es_MX",
    type: "website",
    images: [ogImage],
  },
  twitter: { card: "summary_large_image", title: site.title, description: site.description, images: [ogImage] },
};

export const viewport: Viewport = { themeColor: "#0a0a0f", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${orbitron.variable} ${montserrat.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
