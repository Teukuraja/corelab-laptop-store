import type { Metadata } from "next";

import { fetchSiteSettings } from "@/lib/cms-server";
import { WishlistPage } from "@/views/WishlistPage";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  const brand = settings.brandName || "FLAPTOP";
  const title = `Favorit Saya — ${brand}`;
  const description = `Daftar laptop yang Anda simpan di ${brand}. Pindahkan ke keranjang atau bandingkan dengan satu klik.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page() {
  return <WishlistPage />;
}
