import type { Metadata } from "next";

import { ContentPage } from "@/views/admin/ContentPage";

export const metadata: Metadata = {
  title: "Konten & Promo — FLAPTOP Admin",
  description: "Atur konten beranda dan kupon diskon.",
};

export default function Page() {
  return <ContentPage />;
}
