import type { Metadata } from "next";

import { ReviewsPage } from "@/views/admin/ReviewsPage";

export const metadata: Metadata = {
  title: "Ulasan — FLAPTOP Admin",
  description: "Moderasi ulasan pembeli dan status verifikasi.",
};

export default function Page() {
  return <ReviewsPage />;
}
