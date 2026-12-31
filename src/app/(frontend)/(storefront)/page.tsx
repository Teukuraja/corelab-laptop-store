import type { Metadata } from "next";

import { HomePage } from "@/views/HomePage";

const title = "CoreLab — Toko Laptop Terkurasi dengan Garansi Resmi";
const description =
  "Temukan laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa. Bandingkan spesifikasi, pakai kode promo, dan lacak pesanan Anda di CoreLab.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <HomePage />;
}
