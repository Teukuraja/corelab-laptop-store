"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";

import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { useStore } from "@/context/StoreContext";
import { NUM } from "@/lib/format";
import { MAX_COMPARE } from "@/lib/store-config";
import { cn } from "@/lib/utils";

/** Dok banding mengambang di semua halaman toko saat ada 1+ laptop dipilih. */
export function CompareDock() {
  const { compare, getProduct, toggleCompare, clearCompare } = useStore();
  const pathname = usePathname() ?? "";
  const items = compare.flatMap((id) => {
    const p = getProduct(id);
    return p ? [p] : [];
  });
  if (items.length === 0 || pathname.startsWith("/bandingkan")) return null;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3",
        pathname.startsWith("/produk/") && "max-lg:bottom-24",
      )}
    >
      <section
        aria-label="Daftar banding"
        className="pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl border bg-card p-2 shadow-lg sm:gap-3"
      >
        <div className="flex items-center gap-1.5">
          {items.map((p) => (
            <div key={p.id} className="group relative">
              <ProductImage
                src={p.images[0]?.url}
                alt={p.name}
                className="w-14 rounded-lg sm:w-16"
              />
              <button
                type="button"
                onClick={() => toggleCompare(p.id)}
                aria-label={`Hapus ${p.name} dari daftar banding`}
                className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border bg-background text-foreground"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
        <div className="hidden min-w-0 text-xs sm:block">
          <p className="font-medium">Daftar banding</p>
          <p className={cn("text-muted-foreground", NUM)}>
            {items.length} dari {MAX_COMPARE} laptop
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/bandingkan">
            <GitCompareArrows />
            Bandingkan <span className={NUM}>({items.length})</span>
          </Link>
        </Button>
        <Button size="sm" variant="ghost" onClick={clearCompare} className="max-sm:hidden">
          Kosongkan
        </Button>
      </section>
    </div>
  );
}
