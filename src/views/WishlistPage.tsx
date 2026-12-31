"use client";

import Link from "next/link";
import { GitCompareArrows, Heart, ShoppingBag, Trash2 } from "lucide-react";

import { PageHeader } from "@/components/layout/StorefrontLayout";
import { StockBadge } from "@/components/storefront/Badges";
import { ProductGridSkeleton, defaultVariantId } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, startingPrice, totalStock } from "@/lib/format";
import { cn } from "@/lib/utils";

export function WishlistPage() {
  const {
    wishlist,
    getProduct,
    hydrated,
    brandName,
    addToCart,
    toggleWishlist,
    toggleCompare,
    compare,
  } = useStore();
  const items = wishlist.flatMap((id) => {
    const p = getProduct(id);
    return p && p.status === "published" ? [p] : [];
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Favorit"
        description="Laptop yang Anda simpan. Pindahkan ke keranjang atau bandingkan kapan saja."
      />
      {!hydrated ? (
        <ProductGridSkeleton count={3} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
      ) : items.length === 0 ? (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-2xl border p-12 text-center">
          <Heart className="size-8 text-muted-foreground" strokeWidth={1.25} />
          <p className="font-medium">Belum ada laptop favorit</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Ketuk ikon hati pada kartu produk untuk menyimpannya di sini.
          </p>
          <Button asChild>
            <Link href="/katalog">Jelajahi Katalog</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => {
            const stock = totalStock(p);
            const compared = compare.includes(p.id);
            return (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border bg-card">
                <Link href={`/produk/${p.slug}`}>
                  <ProductImage src={p.images[0]?.url} alt={p.images[0]?.alt ?? p.name} />
                </Link>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">{brandName(p.brandId)}</p>
                    <Link
                      href={`/produk/${p.slug}`}
                      className="block truncate font-semibold tracking-tight hover:underline"
                    >
                      {p.name}
                    </Link>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className={cn("font-semibold", NUM)}>{formatRupiah(startingPrice(p))}</p>
                    <StockBadge stock={stock} />
                  </div>
                  <div className="mt-auto flex gap-2">
                    <Button
                      className="min-w-0 flex-1"
                      disabled={stock <= 0}
                      onClick={() => {
                        const v = defaultVariantId(p);
                        if (v && addToCart(p.id, v)) toggleWishlist(p.id);
                      }}
                    >
                      <ShoppingBag /> Pindah ke Keranjang
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Bandingkan ${p.name}`}
                      aria-pressed={compared}
                      className={cn(compared && "border-highlight text-highlight")}
                      onClick={() => toggleCompare(p.id)}
                    >
                      <GitCompareArrows />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Hapus ${p.name} dari Favorit`}
                      onClick={() => toggleWishlist(p.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
