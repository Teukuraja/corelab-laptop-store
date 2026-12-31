import type { Metadata } from "next";

import { fetchSiteSettings } from "@/lib/cms-server";
import { ComparePage } from "@/views/ComparePage";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await fetchSiteSettings();
  const brand = settings.brandName || "FLAPTOP";
  const title = `Bandingkan Laptop — ${brand}`;
  const description =
    "Bandingkan hingga tiga laptop berdampingan: harga, CPU, GPU, RAM, storage, layar, berat, dan baterai.";
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function Page() {
  return <ComparePage />;
}
