import type { Metadata } from "next";

import { ContentPage } from "@/views/admin/ContentPage";

export const metadata: Metadata = {
  title: "Konten & Promo — CoreLab CMS",
  description: "Atur konten beranda dan kupon diskon CoreLab.",
};

export default function Page() {
  return <ContentPage />;
}
