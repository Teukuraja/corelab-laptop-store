import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";

import { fetchSiteSettings } from "@/lib/cms-server";

import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  const brandName = settings.brandName || "FLAPTOP";
  const siteTitle = settings.siteTitle || `${brandName} — Toko Laptop Pilihan`;
  const siteDescription =
    settings.metaDescription ||
    settings.tagline ||
    `${brandName} menjual laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa dengan garansi resmi 2 tahun dan konsultasi spesifikasi gratis.`;

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://flaptop-store.vercel.app"),
    title: siteTitle,
    description: siteDescription,
    authors: [{ name: brandName }],
    icons: {
      icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    },
    openGraph: {
      title: siteTitle,
      description: siteDescription,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: siteTitle,
      description: siteDescription,
    },
  };
}

const themeScript = `try{if(localStorage.getItem("flaptop:theme")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export default function FrontendRootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="id"
      className={`${plusJakartaSans.variable} dark`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
