"use client";

import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from "lucide-react";

import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah } from "@/lib/format";
import { FREE_SHIPPING_MIN } from "@/lib/store-config";
import { cn } from "@/lib/utils";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    setCheckoutOpen,
    cartLines,
    cartCount,
    subtotal,
    discount,
    couponResult,
    couponCode,
    coupons,
    siteSettings,
    applyCoupon,
    removeCoupon,
    setCartQuantity,
    removeFromCart,
  } = useStore();
  const [code, setCode] = useState("");
  const afterDiscount = subtotal - discount;
  const freeShipping = afterDiscount >= FREE_SHIPPING_MIN;
  const activeCodes = coupons.filter((c) => c.isActive).map((c) => c.code);

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-md"
      >
        <div className="border-b px-5 py-4">
          <SheetTitle className="text-lg tracking-tight">
            Keranjang <span className={cn("text-muted-foreground", NUM)}>({cartCount})</span>
          </SheetTitle>
          <SheetDescription className="sr-only">Daftar laptop di keranjang Anda</SheetDescription>
        </div>

        {cartLines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag className="size-8 text-muted-foreground" strokeWidth={1.25} />
            <p className="font-medium">Keranjang masih kosong</p>
            <p className="text-sm text-muted-foreground">
              Temukan laptop yang pas lalu tambahkan ke keranjang.
            </p>
            <Button asChild>
              <Link href="/katalog" onClick={() => setCartOpen(false)}>
                Lihat Katalog
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-5">
              {cartLines.map(({ item, product, variant, lineTotal }) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex gap-3 py-4">
                  <ProductImage
                    src={product.images[0]?.url}
                    alt={product.name}
                    className="w-24 shrink-0 self-start rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/produk/${product.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="line-clamp-2 text-sm font-medium leading-snug hover:underline"
                      >
                        {product.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantId)}
                        aria-label={`Hapus ${product.name} dari keranjang`}
                        className="shrink-0 text-muted-foreground hover:text-foreground"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <p className={cn("mt-0.5 text-xs text-muted-foreground", NUM)}>
                      {variant.label} · SKU {variant.sku}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center rounded-md border">
                        <button
                          type="button"
                          className="flex size-7 items-center justify-center disabled:opacity-40"
                          aria-label="Kurangi jumlah"
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            setCartQuantity(item.productId, item.variantId, item.quantity - 1)
                          }
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className={cn("w-7 text-center text-sm", NUM)} aria-live="polite">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          className="flex size-7 items-center justify-center disabled:opacity-40"
                          aria-label="Tambah jumlah"
                          disabled={item.quantity >= variant.stock}
                          onClick={() =>
                            setCartQuantity(item.productId, item.variantId, item.quantity + 1)
                          }
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <p className={cn("text-sm font-semibold", NUM)}>{formatRupiah(lineTotal)}</p>
                    </div>
                    {item.quantity >= variant.stock && (
                      <p className={cn("mt-1 text-[11px] text-warning", NUM)}>
                        Maksimal {variant.stock} unit sesuai stok
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <div className="space-y-4 border-t px-5 py-4">
              {couponCode && couponResult ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <Tag className="size-4 shrink-0" />
                    <span className="min-w-0">
                      <span className="block font-medium">{couponCode}</span>
                      <span
                        className={cn(
                          "block text-xs",
                          couponResult.ok ? "text-muted-foreground" : "text-warning",
                        )}
                      >
                        {couponResult.ok ? "Kode promo terpasang" : couponResult.message}
                      </span>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={removeCoupon}
                    aria-label="Lepas kode promo"
                    className="shrink-0 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <form
                  className="space-y-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (applyCoupon(code)) setCode("");
                  }}
                >
                  <div className="flex gap-2">
                    <Input
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder="Kode promo"
                      aria-label="Kode promo"
                      className="uppercase"
                    />
                    <Button type="submit" variant="outline">
                      Pakai
                    </Button>
                  </div>
                  {activeCodes.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {siteSettings.promoStrip || `Kode aktif: ${activeCodes.join(", ")}`}
                    </p>
                  )}
                </form>
              )}

              <dl className={cn("space-y-1.5 text-sm", NUM)}>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatRupiah(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Diskon ({couponCode})</dt>
                    <dd>-{formatRupiah(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatRupiah(afterDiscount)}</dd>
                </div>
              </dl>

              <p className={cn("flex items-start gap-2 text-xs text-muted-foreground", NUM)}>
                <Truck className="mt-0.5 size-3.5 shrink-0" />
                {freeShipping
                  ? "Pesanan ini gratis ongkir ke seluruh Indonesia."
                  : `Tambah ${formatRupiah(FREE_SHIPPING_MIN - afterDiscount)} lagi untuk gratis ongkir. Ongkir dihitung saat checkout.`}
              </p>

              <Button
                className="w-full"
                size="lg"
                onClick={() => {
                  setCartOpen(false);
                  setCheckoutOpen(true);
                }}
              >
                Lanjut Checkout
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
