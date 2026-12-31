import type { Metadata } from "next";

import { fetchSiteSettings, findOrderByCode } from "@/lib/cms-server";
import { TrackOrderPage } from "@/views/TrackOrderPage";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  const brand = settings.brandName || "FLAPTOP";
  const title = `Lacak Pesanan — ${brand}`;
  const description = `Masukkan kode pesanan ${brand} Anda untuk melihat status pembayaran, proses, dan pengiriman.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawKode = Array.isArray(params.kode) ? params.kode[0] : params.kode;
  const kode = typeof rawKode === "string" ? rawKode.trim().toUpperCase() : "";
  const initialOrder = kode ? await findOrderByCode(kode) : null;

  return <TrackOrderPage key={kode} initialCode={kode} initialOrder={initialOrder} />;
}
