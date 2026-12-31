"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, Banknote, Package, ReceiptText } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { AdminHeader, OrderPill, Panel } from "@/components/admin/AdminLayout";
import { useStore } from "@/context/StoreContext";
import { NUM, formatDateTime, formatRupiah, formatRupiahShort, totalRevenue } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/store-config";
import { cn } from "@/lib/utils";

const DAYS = 14;
const dayKey = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
const dayLabel = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }).format(d);

export function DashboardPage() {
  const { orders, products, hydrated, refreshAdminSnapshot } = useStore();
  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    void refreshAdminSnapshot();
    const onFocus = () => {
      void refreshAdminSnapshot();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refreshAdminSnapshot]);
  const active = products.filter((p) => p.status === "published");
  const lowStock = products
    .flatMap((p) => p.variants.map((v) => ({ product: p, variant: v })))
    .filter(({ variant }) => variant.stock <= LOW_STOCK_THRESHOLD)
    .sort((a, b) => a.variant.stock - b.variant.stock);
  const revenue = totalRevenue(orders);
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  const chart = hydrated
    ? Array.from({ length: DAYS }, (_, i) => {
        const d = new Date(nowMs - (DAYS - 1 - i) * 86_400_000);
        const key = dayKey(d);
        const dayOrders = orders.filter(
          (o) => o.status !== "cancelled" && dayKey(new Date(o.createdAt)) === key,
        );
        return { label: dayLabel(d), omzet: dayOrders.reduce((s, o) => s + o.total, 0) };
      })
    : [];

  const kpis = [
    {
      label: "Total Omzet",
      value: formatRupiah(revenue),
      note: "Tidak termasuk pesanan batal",
      icon: Banknote,
    },
    {
      label: "Total Pesanan",
      value: String(orders.length),
      note: `${orders.filter((o) => o.status === "pending").length} menunggu pembayaran`,
      icon: ReceiptText,
    },
    {
      label: "Produk Aktif",
      value: String(active.length),
      note: `${products.length - active.length} draft`,
      icon: Package,
    },
    {
      label: "Stok Menipis",
      value: String(lowStock.length),
      note: `Varian dengan stok ≤ ${LOW_STOCK_THRESHOLD}`,
      icon: AlertTriangle,
    },
  ];

  return (
    <>
      <AdminHeader title="Dashboard" description="Ringkasan penjualan dan kondisi stok toko Anda." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border bg-card p-5">
            <div className="flex items-center justify-between text-muted-foreground">
              <p className="text-xs font-medium">{k.label}</p>
              <k.icon className="size-4" strokeWidth={1.5} />
            </div>
            <p
              className={cn("mt-3 text-2xl font-semibold tracking-tight", NUM)}
              data-testid={`kpi-${k.label}`}
            >
              {k.value}
            </p>
            <p className={cn("mt-1 text-xs text-muted-foreground", NUM)}>{k.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel title="Omzet 14 Hari Terakhir" description="Total nilai pesanan per hari (WIB)">
          <div className="h-72 p-4">
            {hydrated ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    interval="preserveStartEnd"
                    minTickGap={16}
                  />
                  <YAxis
                    width={64}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                    tickFormatter={(v: number) => (v === 0 ? "0" : formatRupiahShort(v))}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--accent)" }}
                    formatter={(value) => [formatRupiah(Number(value)), "Omzet"]}
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      fontSize: 12,
                      color: "var(--foreground)",
                    }}
                    labelStyle={{ color: "var(--muted-foreground)" }}
                    itemStyle={{ color: "var(--foreground)" }}
                  />
                  <Bar dataKey="omzet" fill="var(--highlight)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="shimmer h-full rounded-xl" />
            )}
          </div>
        </Panel>

        <Panel
          title="Peringatan Stok"
          description="Varian yang perlu segera diisi ulang"
          action={
            <Link
              href="/panel-flaptop/produk"
              className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
            >
              Kelola
            </Link>
          }
        >
          <ul className="max-h-72 divide-y overflow-y-auto">
            {lowStock.length === 0 && (
              <li className="p-5 text-sm text-muted-foreground">Semua stok aman.</li>
            )}
            {lowStock.map(({ product, variant }) => (
              <li key={variant.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className={cn("truncate text-xs text-muted-foreground", NUM)}>
                    {variant.label} · {variant.sku}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium",
                    NUM,
                    variant.stock === 0 ? "text-destructive" : "text-warning",
                  )}
                >
                  {variant.stock === 0 ? "Habis" : `Sisa ${variant.stock}`}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel
        className="mt-6"
        title="Pesanan Terbaru"
        action={
          <Link
            href="/panel-flaptop/pesanan"
            className="shrink-0 text-xs text-muted-foreground hover:text-foreground"
          >
            Lihat semua
          </Link>
        }
      >
        <ul className="divide-y">
          {recent.length === 0 && (
            <li className="p-5 text-sm text-muted-foreground">Belum ada pesanan.</li>
          )}
          {recent.map((o) => (
            <li
              key={o.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 sm:grid-cols-[140px_minmax(0,1fr)_auto_auto]"
            >
              <p className={cn("text-sm font-medium", NUM)}>{o.orderCode}</p>
              <div className="min-w-0 max-sm:order-3 max-sm:col-span-2">
                <p className="truncate text-sm">{o.customer.name}</p>
                <p className={cn("truncate text-xs text-muted-foreground", NUM)}>
                  {formatDateTime(o.createdAt)}
                </p>
              </div>
              <OrderPill status={o.status} />
              <p className={cn("text-right text-sm font-medium max-sm:hidden", NUM)}>
                {formatRupiah(o.total)}
              </p>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
