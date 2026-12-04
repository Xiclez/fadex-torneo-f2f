import type { Metadata, Viewport } from "next";
import { Montserrat, Orbitron } from "next/font/google";
import { brand, site, torneo } from "@/content/torneo";
import "./globals.css";

const orbitron = Orbitron({ subsets: ["latin"], weight: ["500", "600", "700", "800", "900"], variable: "--font-orbitron", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

const title = `${torneo.title} · $5,000 · Inscripciones — Fadex Labs`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s · ${site.name}` },
  description: site.description,
  icons: { icon: brand.logo, apple: brand.logo },
  openGraph: { title, description: site.description, type: "website", locale: "es_MX", siteName: site.name, images: [{ url: brand.logo, width: 1024, height: 1024 }] },
  twitter: { card: "summary", title, description: site.description, images: [brand.logo] },
};

export const viewport: Viewport = { themeColor: "#0a0a0f", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${orbitron.variable} ${montserrat.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
