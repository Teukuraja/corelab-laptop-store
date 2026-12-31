"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, PackageSearch, XCircle } from "lucide-react";

import { PageHeader } from "@/components/layout/StorefrontLayout";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/context/StoreContext";
import { NUM, formatDateTime, formatRupiah } from "@/lib/format";
import { ORDER_STATUS_LABEL, ORDER_STEPS } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/cms";

export function TrackOrderPage({
  initialCode = "",
  initialOrder = null,
}: {
  initialCode?: string;
  initialOrder?: Order | null;
}) {
  const router = useRouter();
  const { lookupOrder } = useStore();
  const [kode, setKode] = useState(initialCode);
  const [input, setInput] = useState(initialCode);
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [loading, setLoading] = useState(false);

  const stepIndex = order ? ORDER_STEPS.indexOf(order.status) : -1;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = input.trim().toUpperCase();
    setKode(value);
    router.replace(value ? `/lacak-pesanan?kode=${encodeURIComponent(value)}` : "/lacak-pesanan", {
      scroll: false,
    });
    if (!value) {
      setOrder(null);
      return;
    }
    setLoading(true);
    const found = await lookupOrder(value);
    setOrder(found);
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Lacak Pesanan"
        description="Masukkan kode pesanan yang Anda terima setelah checkout."
      />

      <form className="mt-8 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => void handleSubmit(e)}>
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="Contoh: CL-2026-1001"
          aria-label="Kode pesanan"
          className={cn("h-11 bg-card uppercase", NUM)}
        />
        <Button type="submit" size="lg" className="shrink-0" disabled={loading}>
          <PackageSearch /> {loading ? "Mencari…" : "Lacak"}
        </Button>
      </form>

      {!kode && (
        <p className={cn("mt-4 text-sm text-muted-foreground", NUM)}>
          Coba kode contoh CL-2026-1001, CL-2026-1002, atau kode dari checkout Anda.
        </p>
      )}

      {kode && loading && (
        <div className="shimmer mt-8 h-64 rounded-2xl" role="status" aria-label="Memuat pesanan" />
      )}

      {kode && !loading && !order && (
        <div className="mt-8 rounded-2xl border p-8 text-center">
          <p className="font-medium">Pesanan tidak ditemukan</p>
          <p className={cn("mt-1 text-sm text-muted-foreground", NUM)}>
            Kode {kode} tidak terdaftar. Periksa kembali penulisan kodenya.
          </p>
        </div>
      )}

      {order && !loading && (
        <div className="mt-8 space-y-6">
          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">Kode pesanan</p>
                <h2 className={cn("text-xl font-semibold tracking-tight", NUM)}>
                  {order.orderCode}
                </h2>
                <p className={cn("mt-1 text-xs text-muted-foreground", NUM)}>
                  Dibuat {formatDateTime(order.createdAt)}
                </p>
              </div>
              <span
                className="rounded-full border px-3 py-1 text-xs font-medium"
                data-testid="order-status"
              >
                {ORDER_STATUS_LABEL[order.status]}
              </span>
            </div>

            {order.status === "cancelled" ? (
              <p className="mt-6 flex items-center gap-2 rounded-xl border p-4 text-sm text-muted-foreground">
                <XCircle className="size-4 shrink-0 text-destructive" />
                Pesanan ini dibatalkan. Hubungi tim CoreLab bila Anda membutuhkan bantuan.
              </p>
            ) : (
              <ol className="mt-8 grid grid-cols-4 gap-2" aria-label="Progres pesanan">
                {ORDER_STEPS.map((step, i) => {
                  const done = i <= stepIndex;
                  return (
                    <li
                      key={step}
                      className="relative flex flex-col items-center text-center"
                      aria-current={i === stepIndex ? "step" : undefined}
                    >
                      {i > 0 && (
                        <span
                          className={cn(
                            "absolute right-1/2 top-3.5 h-px w-full -translate-y-1/2",
                            done ? "bg-foreground" : "bg-border",
                          )}
                        />
                      )}
                      <span
                        className={cn(
                          "relative z-10 flex size-7 items-center justify-center rounded-full border text-xs font-medium",
                          NUM,
                          done
                            ? "border-foreground bg-foreground text-background"
                            : "bg-card text-muted-foreground",
                        )}
                      >
                        {done ? <Check className="size-3.5" /> : i + 1}
                      </span>
                      <span
                        className={cn(
                          "mt-2 text-[11px] leading-tight sm:text-xs",
                          done ? "font-medium" : "text-muted-foreground",
                        )}
                      >
                        {ORDER_STATUS_LABEL[step]}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-2xl border bg-card p-5 sm:p-6">
            <h3 className="text-sm font-semibold">Rincian barang</h3>
            <ul className="mt-4 divide-y">
              {order.items.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId}-${item.sku}`}
                  className="flex gap-3 py-3 first:pt-0"
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.productName}
                    className="w-20 shrink-0 self-start rounded-lg"
                  />
                  <div className={cn("min-w-0 flex-1 text-sm", NUM)}>
                    <p className="truncate font-medium">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.variantLabel} · SKU {item.sku}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.quantity} × {formatRupiah(item.unitPrice)}
                    </p>
                  </div>
                  <p className={cn("shrink-0 text-sm font-medium", NUM)}>
                    {formatRupiah(item.unitPrice * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
            <dl className={cn("mt-4 space-y-1.5 border-t pt-4 text-sm", NUM)}>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatRupiah(order.subtotal)}</dd>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">
                    Diskon{order.couponCode ? ` (${order.couponCode})` : ""}
                  </dt>
                  <dd>-{formatRupiah(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Ongkos kirim</dt>
                <dd>
                  {order.shipping.cost === 0 ? "Gratis" : formatRupiah(order.shipping.cost)}
                </dd>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatRupiah(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="grid gap-6 rounded-2xl border bg-card p-5 text-sm sm:grid-cols-2 sm:p-6">
            <div>
              <h3 className="font-semibold">Pengiriman</h3>
              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Kurir</dt>
                  <dd className="text-right">
                    {order.shipping.courier} {order.shipping.service}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Nomor resi</dt>
                  <dd className={cn("text-right", NUM)}>
                    {order.shipping.trackingNumber ?? "Tersedia setelah dikirim"}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Pembayaran</dt>
                  <dd className="text-right">{order.paymentMethod}</dd>
                </div>
              </dl>
            </div>
            <div>
              <h3 className="font-semibold">Alamat tujuan</h3>
              <p className="mt-3">{order.customer.name}</p>
              <p className="text-muted-foreground">
                {order.customer.address}, {order.customer.city}
              </p>
              {order.customer.notes && (
                <p className="mt-1 text-muted-foreground">Catatan: {order.customer.notes}</p>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
