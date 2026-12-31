import type { Metadata } from "next";

import { TaxonomyPage } from "@/views/admin/TaxonomyPage";

export const metadata: Metadata = {
  title: "Merek & Kategori — FLAPTOP Admin",
  description: "Kelola merek dan kategori produk.",
};

export default function Page() {
  return <TaxonomyPage />;
}
