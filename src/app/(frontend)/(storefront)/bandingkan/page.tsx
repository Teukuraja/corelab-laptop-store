import type { Metadata } from "next";

import { ComparePage } from "@/views/ComparePage";

const title = "Bandingkan Laptop — CoreLab";
const description =
  "Bandingkan hingga tiga laptop berdampingan: harga, CPU, GPU, RAM, storage, layar, berat, dan baterai.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return <ComparePage />;
}
