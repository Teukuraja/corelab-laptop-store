import type { Metadata } from "next";

import { ProductsPage } from "@/views/admin/ProductsPage";

export const metadata: Metadata = {
  title: "Produk — CoreLab CMS",
  description: "Kelola produk, varian, stok, dan foto CoreLab.",
};

export default function Page() {
  return <ProductsPage />;
}
