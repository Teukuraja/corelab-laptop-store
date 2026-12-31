import type { Metadata } from "next";

import { fetchSiteSettings } from "@/lib/cms-server";
import { HomePage } from "@/views/HomePage";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  const brand = settings.brandName || "FLAPTOP";
  const title = settings.siteTitle || `${brand} — Toko Laptop Pilihan`;
  const description =
    settings.metaDescription ||
    settings.tagline ||
    `Temukan laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa di ${brand}.`;

  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page() {
  return <HomePage />;
}
