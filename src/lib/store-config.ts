import type { CpuSeries, GpuSeries, OrderStatus } from "@/types/cms";

export const STORE_NAME = "FLAPTOP";
export const LOW_STOCK_THRESHOLD = 5;
export const MAX_COMPARE = 3;
/** Belanja di atas nilai ini bebas ongkos kirim. */
export const FREE_SHIPPING_MIN = 15_000_000;

export const CPU_SERIES: [CpuSeries, ...CpuSeries[]] = [
  "Apple M-Series",
  "Intel Core Ultra",
  "Intel Core i7/i9",
  "AMD Ryzen",
];
export const GPU_SERIES: [GpuSeries, ...GpuSeries[]] = [
  "Integrated",
  "RTX 4050",
  "RTX 4060",
  "RTX 4070",
];
export const RAM_OPTIONS = [8, 16, 32];
export const STORAGE_OPTIONS = [512, 1024, 2048];
export const SCREEN_BUCKETS = [
  { id: "13", label: "13 inci" },
  { id: "14", label: "14 inci" },
  { id: "15-16", label: "15–16 inci" },
] as const;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Menunggu Pembayaran",
  processing: "Diproses",
  shipped: "Dikirim",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
export const ORDER_STATUSES: [OrderStatus, ...OrderStatus[]] = [
  "pending",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];
/** Urutan langkah pada halaman Lacak Pesanan. */
export const ORDER_STEPS: OrderStatus[] = ["pending", "processing", "shipped", "completed"];

export const COURIERS = [
  { id: "jne-yes", courier: "JNE", service: "YES · 1 hari", cost: 85_000 },
  { id: "sicepat-best", courier: "SiCepat", service: "BEST · 1–2 hari", cost: 65_000 },
  { id: "jnt-ez", courier: "J&T Express", service: "EZ · 2–3 hari", cost: 48_000 },
] as const;

export const PAYMENT_METHODS = [
  "Transfer Bank BCA",
  "Transfer Bank Mandiri",
  "QRIS",
  "Kartu Kredit / Debit",
  "Cicilan 0% 12 Bulan",
] as const;

export const SORT_OPTIONS = [
  { id: "terbaru", label: "Terbaru" },
  { id: "harga-terendah", label: "Harga Terendah" },
  { id: "harga-tertinggi", label: "Harga Tertinggi" },
  { id: "rating", label: "Rating Tertinggi" },
] as const;
export type SortKey = (typeof SORT_OPTIONS)[number]["id"];
