import type { Metadata } from "next";

import { ReviewsPage } from "@/views/admin/ReviewsPage";

export const metadata: Metadata = {
  title: "Ulasan — CoreLab CMS",
  description: "Moderasi ulasan pembeli dan status verifikasi CoreLab.",
};

export default function Page() {
  return <ReviewsPage />;
}
