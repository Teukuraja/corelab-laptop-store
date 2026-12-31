"use client";

import Link from "next/link";
import { Eye, Heart, Plus } from "lucide-react";

import { Rating, SpecBadge, StockBadge } from "@/components/storefront/Badges";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useStore } from "@/context/StoreContext";
import {
  NUM,
  discountPercent,
  formatRupiah,
  specBadges,
  startingOriginalPrice,
  startingPrice,
  totalStock,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/cms";

/** Varian termurah yang masih ada stoknya (dipakai tombol + Keranjang). */
export function defaultVariantId(product: Product): string | undefined {
  const sorted = [...product.variants].sort((a, b) => a.price - b.price);
  return (sorted.find((v) => v.stock > 0) ?? sorted[0])?.id;
}

export function ProductCard({
  product,
  className,
  priority = false,
}: {
  product: Product;
  className?: string;
  priority?: boolean;
}) {
  const { brandName, wishlist, compare, toggleWishlist, toggleCompare, addToCart, setQuickViewId } =
    useStore();
  const price = startingPrice(product);
  const original = startingOriginalPrice(product);
  const discount = discountPercent(price, original);
  const stock = totalStock(product);
  const wished = wishlist.includes(product.id);
  const compared = compare.includes(product.id);
  const compareId = `banding-${product.id}`;

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:bg-accent/60",
        className,
      )}
    >
      <div className="relative">
        <Link href={`/produk/${product.slug}`} aria-label={product.name}>
          <ProductImage
            src={product.images[0]?.url}
            alt={product.images[0]?.alt ?? product.name}
            priority={priority}
          />
        </Link>
        <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
          {discount > 0 && (
            <span
              className={cn(
                "rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground",
                NUM,
              )}
            >
              Hemat {discount}%
            </span>
          )}
          {product.isNew && (
            <span className="rounded-full border border-white/25 bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              Baru
            </span>
          )}
        </div>
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-pressed={wished}
            aria-label={
              wished ? `Hapus ${product.name} dari Favorit` : `Simpan ${product.name} ke Favorit`
            }
            className="flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            <Heart className={cn("size-4", wished && "fill-white")} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewId(product.id)}
            aria-label={`Lihat cepat ${product.name}`}
            className="flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70"
          >
            <Eye className="size-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span className="truncate">{brandName(product.brandId)}</span>
            <Rating rating={product.rating} className="shrink-0" />
          </div>
          <Link
            href={`/produk/${product.slug}`}
            className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight hover:underline"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex flex-wrap gap-1">
          {specBadges(product).map((b) => (
            <SpecBadge key={b}>{b}</SpecBadge>
          ))}
        </div>

        <div className="mt-auto space-y-3">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Mulai dari</p>
              <p className={cn("text-base font-semibold tracking-tight", NUM)}>
                {formatRupiah(price)}
              </p>
              {original && (
                <p className={cn("text-xs text-muted-foreground line-through", NUM)}>
                  {formatRupiah(original)}
                </p>
              )}
            </div>
            <StockBadge stock={stock} className="shrink-0" />
          </div>

          <div className="flex items-center justify-between gap-2 border-t pt-3">
            <label
              htmlFor={compareId}
              className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground"
            >
              <Checkbox
                id={compareId}
                checked={compared}
                onCheckedChange={() => toggleCompare(product.id)}
                className="data-[state=checked]:border-highlight data-[state=checked]:bg-highlight data-[state=checked]:text-highlight-foreground"
              />
              Bandingkan
            </label>
            <Button
              size="sm"
              disabled={stock <= 0}
              onClick={() => {
                const variantId = defaultVariantId(product);
                if (variantId) addToCart(product.id, variantId);
              }}
            >
              <Plus />
              Keranjang
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card" aria-hidden="true">
      <div className="shimmer aspect-[4/3] w-full" />
      <div className="space-y-3 p-4">
        <div className="shimmer h-3 w-1/3 rounded" />
        <div className="shimmer h-4 w-4/5 rounded" />
        <div className="flex gap-1">
          <div className="shimmer h-5 w-16 rounded" />
          <div className="shimmer h-5 w-20 rounded" />
          <div className="shimmer h-5 w-14 rounded" />
        </div>
        <div className="shimmer h-5 w-1/2 rounded" />
        <div className="shimmer h-8 w-full rounded-md" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div className={className} role="status" aria-label="Memuat produk">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
