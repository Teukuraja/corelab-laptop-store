import type { Metadata } from "next";
import { Suspense } from "react";

import { ProductGridSkeleton } from "@/components/storefront/ProductCard";
import { CatalogPage } from "@/views/CatalogPage";

const title = "Katalog Laptop — CoreLab";
const description =
  "Jelajahi semua laptop CoreLab. Saring berdasarkan merek, kategori, CPU, RAM, storage, GPU, ukuran layar, dan harga.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <ProductGridSkeleton className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
        </div>
      }
    >
      <CatalogPage />
    </Suspense>
  );
}
