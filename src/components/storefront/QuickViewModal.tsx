"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, GitCompareArrows, Heart, ShoppingBag } from "lucide-react";

import { Rating, SpecBadge, StockBadge } from "@/components/storefront/Badges";
import { defaultVariantId } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { VariantSelector } from "@/components/storefront/VariantSelector";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, specBadges } from "@/lib/format";
import { cn } from "@/lib/utils";

export function QuickViewModal() {
  const {
    quickViewId,
    setQuickViewId,
    getProduct,
    brandName,
    addToCart,
    toggleWishlist,
    toggleCompare,
    wishlist,
    compare,
  } = useStore();
  const product = quickViewId ? getProduct(quickViewId) : undefined;
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});

  const variantId = product
    ? (selectedMap[product.id] ?? defaultVariantId(product))
    : undefined;
  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0];

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && setQuickViewId(null)}>
      <DialogContent className="max-h-[92vh] max-w-3xl gap-0 overflow-y-auto rounded-2xl bg-card p-0 sm:rounded-2xl">
        {product && variant && (
          <div className="grid md:grid-cols-2">
            <ProductImage
              src={product.images[0]?.url}
              alt={product.images[0]?.alt ?? product.name}
              className="md:aspect-auto md:h-full md:min-h-[360px]"
            />
            <div className="flex flex-col gap-4 p-5 sm:p-6">
              <div>
                <p className="text-xs text-muted-foreground">{brandName(product.brandId)}</p>
                <DialogTitle className="mt-1 text-xl font-semibold tracking-tight">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm">{product.tagline}</DialogDescription>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Rating rating={product.rating} count={product.reviewCount} />
                  <StockBadge stock={variant.stock} />
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {specBadges(product).map((b) => (
                  <SpecBadge key={b}>{b}</SpecBadge>
                ))}
              </div>
              <VariantSelector
                variants={product.variants}
                selectedId={variant.id}
                onSelect={(id) => setSelectedMap((m) => ({ ...m, [product.id]: id }))}
              />
              <div>
                <p className={cn("text-2xl font-semibold tracking-tight", NUM)}>
                  {formatRupiah(variant.price)}
                </p>
                <p className={cn("text-xs text-muted-foreground", NUM)}>SKU {variant.sku}</p>
              </div>
              <div className="mt-auto flex flex-wrap gap-2">
                <Button
                  className="flex-1"
                  disabled={variant.stock <= 0}
                  onClick={() => {
                    if (addToCart(product.id, variant.id)) setQuickViewId(null);
                  }}
                >
                  <ShoppingBag />
                  {variant.stock <= 0 ? "Stok Habis" : "Tambah ke Keranjang"}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Simpan ke Favorit"
                  aria-pressed={wishlist.includes(product.id)}
                  onClick={() => toggleWishlist(product.id)}
                >
                  <Heart className={cn(wishlist.includes(product.id) && "fill-current")} />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Bandingkan"
                  aria-pressed={compare.includes(product.id)}
                  onClick={() => toggleCompare(product.id)}
                  className={cn(compare.includes(product.id) && "border-highlight text-highlight")}
                >
                  <GitCompareArrows />
                </Button>
              </div>
              <Link
                href={`/produk/${product.slug}`}
                onClick={() => setQuickViewId(null)}
                className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
              >
                Lihat detail lengkap <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
