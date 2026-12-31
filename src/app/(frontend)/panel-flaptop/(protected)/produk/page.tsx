import type { Metadata } from "next";

import { ProductsPage } from "@/views/admin/ProductsPage";

export const metadata: Metadata = {
  title: "Produk — FLAPTOP Admin",
  description: "Kelola produk, varian, stok, dan foto.",
};

export default function Page() {
  return <ProductsPage />;
}
