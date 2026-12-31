import type { Metadata } from "next";

import { WishlistPage } from "@/views/WishlistPage";

const title = "Favorit Saya — CoreLab";
const description =
  "Daftar laptop yang Anda simpan di CoreLab. Pindahkan ke keranjang atau bandingkan dengan satu klik.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <WishlistPage />;
}
