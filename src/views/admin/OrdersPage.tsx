"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, RefreshCw, Search } from "lucide-react";

import { AdminHeader, OrderPill, Panel, TableWrap, td, th } from "@/components/admin/AdminLayout";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/context/StoreContext";
import { NUM, formatDateTime, formatRupiah } from "@/lib/format";
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/types/cms";

function StatusSelect({ order, className }: { order: Order; className?: string }) {
  const { updateOrderStatus } = useStore();
  return (
    <Select
      value={order.status}
      onValueChange={(v) => void updateOrderStatus(order.id, v as OrderStatus)}
    >
      <SelectTrigger
        className={cn("h-8 w-48 text-xs", className)}
        aria-label={`Status pesanan ${order.orderCode}`}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ORDER_STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {ORDER_STATUS_LABEL[s]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function OrdersPage() {
  const { orders, updateOrderStatus, refreshAdminSnapshot } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("semua");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshAdminSnapshot();
    setRefreshing(false);
  }, [refreshAdminSnapshot]);

  useEffect(() => {
    void refreshAdminSnapshot();
    const onFocus = () => {
      void refreshAdminSnapshot();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshAdminSnapshot();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshAdminSnapshot]);

  const detail = orders.find((o) => o.id === detailId);
  const [trackingState, setTrackingState] = useState<{
    orderId: string;
    base: string;
    value: string;
  } | null>(null);
  const [savingTracking, setSavingTracking] = useState(false);

  const detailBaseTracking = detail?.shipping.trackingNumber ?? "";
  const trackingDraft =
    detail && trackingState?.orderId === detail.id && trackingState.base === detailBaseTracking
      ? trackingState.value
      : detailBaseTracking;

  const q = query.trim().toLowerCase();
  const rows = [...orders]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter(
      (o) =>
        (status === "semua" || o.status === status) &&
        (!q ||
          `${o.orderCode} ${o.customer.name} ${o.customer.email} ${o.customer.city}`
            .toLowerCase()
            .includes(q)),
    );

  return (
    <>
      <AdminHeader
        title="Pesanan"
        description="Semua pesanan real-time dari Neon DB, termasuk checkout baru dari toko. Perubahan status & resi langsung terlihat di Lacak Pesanan."
      >
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={refreshing}
          onClick={() => void handleRefresh()}
        >
          <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
          {refreshing ? "Memuat…" : "Muat Ulang"}
        </Button>
      </AdminHeader>
      <Panel>
        <div className="flex flex-col gap-2 border-b p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari kode, nama, email, atau kota"
              aria-label="Cari pesanan"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="sm:w-52" aria-label="Filter status pesanan">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua status</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {ORDER_STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TableWrap minWidth={900}>
          <thead>
            <tr className="border-b">
              <th className={th}>Kode</th>
              <th className={th}>Tanggal</th>
              <th className={th}>Pelanggan</th>
              <th className={cn(th, "text-right")}>Barang</th>
              <th className={cn(th, "text-right")}>Total</th>
              <th className={th}>Status</th>
              <th className={cn(th, "text-right")}>Detail</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-10 text-center text-muted-foreground">
                  Tidak ada pesanan yang cocok.
                </td>
              </tr>
            )}
            {rows.map((o) => (
              <tr
                key={o.id}
                className="border-b transition-colors last:border-0 hover:bg-accent/50"
              >
                <td className={cn(td, "font-medium", NUM)}>{o.orderCode}</td>
                <td className={cn(td, "whitespace-nowrap text-muted-foreground", NUM)}>
                  {formatDateTime(o.createdAt)}
                </td>
                <td className={td}>
                  <p className="max-w-44 truncate">{o.customer.name}</p>
                  <p className="max-w-44 truncate text-xs text-muted-foreground">
                    {o.customer.city}
                  </p>
                </td>
                <td className={cn(td, "text-right", NUM)}>
                  {o.items.reduce((s, i) => s + i.quantity, 0)}
                </td>
                <td className={cn(td, "text-right font-medium", NUM)}>
                  {formatRupiah(o.total)}
                </td>
                <td className={td}>
                  <StatusSelect order={o} />
                </td>
                <td className={cn(td, "text-right")}>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Lihat detail ${o.orderCode}`}
                    onClick={() => setDetailId(o.id)}
                  >
                    <Eye />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>

      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetailId(null)}>
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-2xl bg-card sm:rounded-2xl">
          {detail && (
            <>
              <DialogHeader className="text-left">
                <DialogTitle className={cn("tracking-tight", NUM)}>
                  Pesanan {detail.orderCode}
                </DialogTitle>
                <DialogDescription className={NUM}>
                  Dibuat {formatDateTime(detail.createdAt)}
                </DialogDescription>
              </DialogHeader>
              <div className="flex flex-wrap items-center gap-3">
                <OrderPill status={detail.status} />
                <StatusSelect order={detail} />
              </div>
              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div className="rounded-xl border p-4">
                  <p className="text-xs font-medium text-muted-foreground">Pelanggan</p>
                  <p className="mt-2 font-medium">{detail.customer.name}</p>
                  <p className={cn("text-muted-foreground", NUM)}>{detail.customer.phone}</p>
                  <p className="break-all text-muted-foreground">{detail.customer.email}</p>
                  <p className="mt-2 text-muted-foreground">
                    {detail.customer.address}, {detail.customer.city}
                  </p>
                  {detail.customer.notes && (
                    <p className="mt-2 text-muted-foreground">Catatan: {detail.customer.notes}</p>
                  )}
                </div>
                <div className="rounded-xl border p-4">
                  <p className="text-xs font-medium text-muted-foreground">
                    Pengiriman &amp; pembayaran
                  </p>
                  <p className="mt-2">
                    {detail.shipping.courier} {detail.shipping.service}
                  </p>
                  <form
                    className="mt-2 flex gap-1.5"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSavingTracking(true);
                      await updateOrderStatus(detail.id, detail.status, trackingDraft.trim());
                      setSavingTracking(false);
                    }}
                  >
                    <Input
                      value={trackingDraft}
                      onChange={(e) =>
                        setTrackingState({
                          orderId: detail.id,
                          base: detailBaseTracking,
                          value: e.target.value.toUpperCase(),
                        })
                      }
                      placeholder="Nomor resi"
                      aria-label="Nomor resi"
                      className={cn("h-8 text-xs uppercase", NUM)}
                    />
                    <Button type="submit" size="sm" variant="outline" disabled={savingTracking}>
                      Simpan
                    </Button>
                  </form>
                  <p className="mt-2">{detail.paymentMethod}</p>
                  {detail.couponCode && (
                    <p className="text-muted-foreground">Kupon: {detail.couponCode}</p>
                  )}
                </div>
              </div>
              <ul className="divide-y rounded-xl border">
                {detail.items.map((item) => (
                  <li key={`${item.productId}-${item.variantId}-${item.sku}`} className="flex gap-3 p-3">
                    <ProductImage
                      src={item.imageUrl}
                      alt=""
                      sizes="64px"
                      className="w-16 shrink-0 self-start rounded-md"
                    />
                    <div className={cn("min-w-0 flex-1 text-sm", NUM)}>
                      <p className="truncate font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.variantLabel} · {item.sku}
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
              <dl className={cn("space-y-1.5 text-sm", NUM)}>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatRupiah(detail.subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Diskon</dt>
                  <dd>-{formatRupiah(detail.discount)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Ongkos kirim</dt>
                  <dd>
                    {detail.shipping.cost === 0 ? "Gratis" : formatRupiah(detail.shipping.cost)}
                  </dd>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatRupiah(detail.total)}</dd>
                </div>
              </dl>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
