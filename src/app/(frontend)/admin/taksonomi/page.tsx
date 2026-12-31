import type { Metadata } from "next";

import { TaxonomyPage } from "@/views/admin/TaxonomyPage";

export const metadata: Metadata = {
  title: "Merek & Kategori — CoreLab CMS",
  description: "Kelola merek dan kategori CoreLab.",
};

export default function Page() {
  return <TaxonomyPage />;
}
