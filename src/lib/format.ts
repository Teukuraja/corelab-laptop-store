/**
 * Helper murni (tanpa React) untuk format, filter/sort katalog, kupon,
 * perbandingan, dan metadata SEO. Kompatibel penuh dengan Server & Client Component Next.js.
 */
import { validateCmsImportPayload } from "@/lib/cms-schema";
import {
  FREE_SHIPPING_MIN,
  LOW_STOCK_THRESHOLD,
  STORE_NAME,
  type SortKey,
} from "@/lib/store-config";
import type {
  Brand,
  Category,
  CmsExportPayload,
  Coupon,
  Order,
  Product,
  ProductVariant,
} from "@/types/cms";

/** Kelas Tailwind untuk semua angka (harga, SKU, metrik, spesifikasi numerik). */
export const NUM = "tabular-nums";

const idNumber = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 18999000 -> "Rp 18.999.000" */
export function formatRupiah(value: number): string {
  const rounded = Math.round(value);
  return `${rounded < 0 ? "-" : ""}Rp ${idNumber.format(Math.abs(rounded))}`;
}

/** 18999000 -> "Rp 19 jt" (ringkas untuk sumbu grafik). */
export function formatRupiahShort(value: number): string {
  if (value >= 1_000_000_000) return `Rp ${(value / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  if (value >= 1_000_000) return `Rp ${Math.round(value / 1_000_000)} jt`;
  return formatRupiah(value);
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

/** 512 -> "512GB", 1024 -> "1TB" */
export function formatStorage(gb: number): string {
  return gb >= 1024 ? `${formatNumber(gb / 1024, gb % 1024 === 0 ? 0 : 1)}TB` : `${gb}GB`;
}

export function variantLabel(ramGB: number, storageGB: number): string {
  return `${ramGB}GB / ${formatStorage(storageGB)}`;
}

const dateFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});
const dateTimeFmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "-" : dateFmt.format(d);
}
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "-" : `${dateTimeFmt.format(d)} WIB`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/* ------------------------------ Produk ------------------------------ */

export function totalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
}

export function lowestVariant(product: Product): ProductVariant | undefined {
  return product.variants.reduce<ProductVariant | undefined>(
    (best, v) => (!best || v.price < best.price ? v : best),
    undefined,
  );
}

/** Harga mulai dari (varian termurah). */
export function startingPrice(product: Product): number {
  return lowestVariant(product)?.price ?? product.basePrice;
}

/** Harga coret untuk badge diskon: level produk, atau milik varian termurah. */
export function startingOriginalPrice(product: Product): number | undefined {
  const original = product.originalPrice ?? lowestVariant(product)?.originalPrice;
  return original && original > startingPrice(product) ? original : undefined;
}

export function discountPercent(price: number, originalPrice?: number): number {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export type StockState = "habis" | "menipis" | "tersedia";
export function stockState(stock: number): StockState {
  if (stock <= 0) return "habis";
  if (stock <= LOW_STOCK_THRESHOLD) return "menipis";
  return "tersedia";
}
export function stockLabel(stock: number): string {
  const state = stockState(stock);
  if (state === "habis") return "Stok Habis";
  if (state === "menipis") return `Sisa ${stock} unit`;
  return "Stok Tersedia";
}

export function maxRam(product: Product): number {
  return Math.max(0, ...product.variants.map((v) => v.ramGB));
}
export function maxStorage(product: Product): number {
  return Math.max(0, ...product.variants.map((v) => v.storageGB));
}

export function screenBucket(inch: number): "13" | "14" | "15-16" {
  if (inch < 13.9) return "13";
  if (inch < 15) return "14";
  return "15-16";
}

/** Tiga badge spesifikasi ringkas untuk kartu produk. */
export function specBadges(product: Product): string[] {
  const { specs } = product;
  const cpu = specs.cpu.replace(/^(Intel|AMD|Apple)\s+/i, "");
  const rams = [...new Set(product.variants.map((v) => v.ramGB))].sort((a, b) => a - b);
  const ram =
    rams.length > 1 ? `${rams[0]}–${rams[rams.length - 1]}GB RAM` : `${rams[0] ?? 0}GB RAM`;
  const third =
    specs.gpuSeries === "Integrated"
      ? `${formatNumber(specs.displaySizeInch, 1).replace(",0", "")}" ${specs.refreshRateHz}Hz`
      : specs.gpuSeries;
  return [cpu, ram, third];
}

/* --------------------------- Filter & sort --------------------------- */

export interface CatalogFilters {
  q?: string;
  kategori?: string[];
  merek?: string[];
  cpu?: string[];
  ram?: number[];
  storage?: number[];
  gpu?: string[];
  layar?: string[];
  minHarga?: number;
  maxHarga?: number;
  stok?: boolean;
  sort?: SortKey;
}

export interface CatalogLookups {
  brands: Brand[];
  categories: Category[];
}

function has<T>(list: T[] | undefined): list is T[] {
  return Array.isArray(list) && list.length > 0;
}

/** Hanya produk berstatus `published` yang tampil di toko. */
export function publishedProducts(products: Product[]): Product[] {
  return products.filter((p) => p.status === "published");
}

export function matchesSearch(product: Product, q: string, lookups: CatalogLookups): boolean {
  const tokens = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const brand = lookups.brands.find((b) => b.id === product.brandId)?.name ?? "";
  const category = lookups.categories.find((c) => c.id === product.categoryId)?.name ?? "";
  const haystack = [
    product.name,
    brand,
    category,
    product.tagline,
    product.specs.cpu,
    product.specs.cpuSeries,
    product.specs.gpu,
    product.specs.gpuSeries,
    product.specs.os,
    `${product.specs.displaySizeInch} inci`,
    `${product.specs.refreshRateHz}hz`,
    ...product.variants.map((v) => `${v.label} ${v.ramGB}gb ${formatStorage(v.storageGB)} ${v.sku}`),
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((t) => haystack.includes(t));
}

export function filterProducts(
  products: Product[],
  filters: CatalogFilters,
  lookups: CatalogLookups,
): Product[] {
  const brandIds = has(filters.merek)
    ? lookups.brands.filter((b) => filters.merek?.includes(b.slug)).map((b) => b.id)
    : null;
  const categoryIds = has(filters.kategori)
    ? lookups.categories.filter((c) => filters.kategori?.includes(c.slug)).map((c) => c.id)
    : null;

  return publishedProducts(products).filter((p) => {
    if (filters.q && !matchesSearch(p, filters.q, lookups)) return false;
    if (brandIds && !brandIds.includes(p.brandId)) return false;
    if (categoryIds && !categoryIds.includes(p.categoryId)) return false;
    if (has(filters.cpu) && !filters.cpu.includes(p.specs.cpuSeries)) return false;
    if (has(filters.gpu) && !filters.gpu.includes(p.specs.gpuSeries)) return false;
    if (has(filters.layar) && !filters.layar.includes(screenBucket(p.specs.displaySizeInch)))
      return false;
    if (has(filters.ram) && !p.variants.some((v) => filters.ram?.includes(v.ramGB))) return false;
    if (has(filters.storage) && !p.variants.some((v) => filters.storage?.includes(v.storageGB)))
      return false;
    if (filters.minHarga !== undefined || filters.maxHarga !== undefined) {
      const min = filters.minHarga ?? 0;
      const max = filters.maxHarga ?? Number.POSITIVE_INFINITY;
      if (!p.variants.some((v) => v.price >= min && v.price <= max)) return false;
    }
    if (filters.stok && totalStock(p) <= 0) return false;
    return true;
  });
}

export function sortProducts(products: Product[], sort: SortKey = "terbaru"): Product[] {
  const list = [...products];
  switch (sort) {
    case "harga-terendah":
      return list.sort((a, b) => startingPrice(a) - startingPrice(b));
    case "harga-tertinggi":
      return list.sort((a, b) => startingPrice(b) - startingPrice(a));
    case "rating":
      return list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    case "terbaru":
    default:
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function priceBounds(products: Product[]): { min: number; max: number } {
  const prices = publishedProducts(products).flatMap((p) => p.variants.map((v) => v.price));
  if (prices.length === 0) return { min: 0, max: 50_000_000 };
  return {
    min: Math.floor(Math.min(...prices) / 1_000_000) * 1_000_000,
    max: Math.ceil(Math.max(...prices) / 1_000_000) * 1_000_000,
  };
}

/* ------------------------------- Kupon ------------------------------- */

export interface CouponResult {
  ok: boolean;
  discount: number;
  message: string;
  coupon?: Coupon;
}

/** Validasi kode promo terhadap koleksi Coupons di CMS. */
export function evaluateCoupon(
  code: string | null | undefined,
  coupons: Coupon[],
  subtotal: number,
): CouponResult {
  const normalized = (code ?? "").trim().toUpperCase();
  if (!normalized) return { ok: false, discount: 0, message: "Masukkan kode promo terlebih dahulu." };
  const coupon = coupons.find((c) => c.code.toUpperCase() === normalized);
  if (!coupon) return { ok: false, discount: 0, message: `Kode promo ${normalized} tidak ditemukan.` };
  if (!coupon.isActive)
    return { ok: false, discount: 0, message: `Kode promo ${coupon.code} sedang tidak aktif.`, coupon };
  if (subtotal < coupon.minSpend)
    return {
      ok: false,
      discount: 0,
      message: `Minimal belanja ${formatRupiah(coupon.minSpend)} untuk memakai ${coupon.code}.`,
      coupon,
    };
  let discount =
    coupon.type === "percent" ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.type === "percent" && coupon.maxDiscount !== undefined)
    discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.max(0, Math.min(discount, subtotal));
  return {
    ok: true,
    discount,
    message: `Kode ${coupon.code} dipakai. Anda hemat ${formatRupiah(discount)}.`,
    coupon,
  };
}

export function couponSummary(coupon: Coupon): string {
  const value =
    coupon.type === "percent" ? `Diskon ${coupon.value}%` : `Potongan ${formatRupiah(coupon.value)}`;
  const cap =
    coupon.type === "percent" && coupon.maxDiscount !== undefined
      ? `, maks. ${formatRupiah(coupon.maxDiscount)}`
      : "";
  return `${value}${cap} · min. belanja ${formatRupiah(coupon.minSpend)}`;
}

export function shippingCost(subtotalAfterDiscount: number, courierCost: number): number {
  return subtotalAfterDiscount >= FREE_SHIPPING_MIN ? 0 : courierCost;
}

/* ------------------------------ Pesanan ------------------------------ */

/** Tahun berjalan (WIB / Asia/Jakarta) untuk prefix kode pesanan FL-{TAHUN}-XXXX. */
export function currentOrderYear(now: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);
  const parsed = Number.parseInt(formatted, 10);
  return Number.isFinite(parsed) ? parsed : now.getFullYear();
}

/** Kode berikutnya dengan pola dinamis FL-{TAHUN_SEKARANG}-XXXX (melanjutkan nomor urut terbesar). */
export function nextOrderCode(
  orders: Pick<Order, "orderCode">[],
  year: number = currentOrderYear(),
): string {
  const max = orders.reduce((m, o) => {
    const n = Number.parseInt(o.orderCode.split("-").pop() ?? "", 10);
    return Number.isFinite(n) ? Math.max(m, n) : m;
  }, 1000);
  return `FL-${year}-${String(max + 1).padStart(4, "0")}`;
}

/** Omzet: semua pesanan kecuali yang dibatalkan. */
export function totalRevenue(orders: Order[]): number {
  return orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
}

/* ---------------------------- Perbandingan ---------------------------- */

export type CompareRowKey =
  | "harga"
  | "cpu"
  | "gpu"
  | "ram"
  | "storage"
  | "layar"
  | "refresh"
  | "berat"
  | "baterai"
  | "os";

export interface CompareRow {
  key: CompareRowKey;
  label: string;
  values: string[];
  /** Indeks kolom yang unggul (kosong bila setara / tidak dinilai). */
  winners: number[];
  isDifferent: boolean;
}

function pickWinners(nums: number[], better: "lower" | "higher"): number[] {
  if (nums.length < 2) return [];
  const best = better === "lower" ? Math.min(...nums) : Math.max(...nums);
  if (nums.every((n) => n === best)) return [];
  return nums.flatMap((n, i) => (n === best ? [i] : []));
}

export function buildCompareRows(products: Product[]): CompareRow[] {
  const row = (
    key: CompareRowKey,
    label: string,
    values: string[],
    numeric?: { nums: number[]; better: "lower" | "higher" },
  ): CompareRow => ({
    key,
    label,
    values,
    winners: numeric ? pickWinners(numeric.nums, numeric.better) : [],
    isDifferent: new Set(values).size > 1,
  });
  const prices = products.map(startingPrice);
  const rams = products.map(maxRam);
  const storages = products.map(maxStorage);
  return [
    row("harga", "Harga mulai", prices.map(formatRupiah), { nums: prices, better: "lower" }),
    row(
      "cpu",
      "CPU",
      products.map((p) => p.specs.cpu),
    ),
    row(
      "gpu",
      "GPU",
      products.map((p) => p.specs.gpu),
    ),
    row(
      "ram",
      "RAM (maks.)",
      rams.map((r) => `${r}GB`),
      { nums: rams, better: "higher" },
    ),
    row("storage", "Storage (maks.)", storages.map(formatStorage), {
      nums: storages,
      better: "higher",
    }),
    row(
      "layar",
      "Layar",
      products.map((p) => `${formatNumber(p.specs.displaySizeInch, 1)}" · ${p.specs.displayRes}`),
    ),
    row(
      "refresh",
      "Refresh Rate",
      products.map((p) => `${p.specs.refreshRateHz} Hz`),
      { nums: products.map((p) => p.specs.refreshRateHz), better: "higher" },
    ),
    row(
      "berat",
      "Berat",
      products.map((p) => `${formatNumber(p.specs.weightKg, 2)} kg`),
      { nums: products.map((p) => p.specs.weightKg), better: "lower" },
    ),
    row(
      "baterai",
      "Baterai",
      products.map((p) => `${formatNumber(p.specs.batteryWh, 1).replace(",0", "")} Wh`),
      { nums: products.map((p) => p.specs.batteryWh), better: "higher" },
    ),
    row(
      "os",
      "OS",
      products.map((p) => p.specs.os),
    ),
  ];
}

/* ------------------------- Panduan Pilih Laptop ------------------------- */

export interface QuizAnswers {
  /** slug kategori */
  need: string;
  budgetMin: number;
  budgetMax: number;
  priority: "mobilitas" | "performa" | "seimbang";
}

export function recommendLaptops(
  products: Product[],
  categories: Category[],
  answers: QuizAnswers,
  limit = 3,
): Product[] {
  const categoryId = categories.find((c) => c.slug === answers.need)?.id;
  const scored = publishedProducts(products)
    .filter((p) => totalStock(p) > 0)
    .map((p) => {
      const price = startingPrice(p);
      let score = 0;
      if (p.categoryId === categoryId) score += 50;
      if (price >= answers.budgetMin && price <= answers.budgetMax) score += 40;
      else {
        const gap = price < answers.budgetMin ? answers.budgetMin - price : price - answers.budgetMax;
        score += Math.max(0, 25 - gap / 400_000);
      }
      const mobility = Math.max(0, 2.6 - p.specs.weightKg) * 10 + p.specs.batteryWh / 10;
      const power =
        maxRam(p) / 2 +
        p.specs.refreshRateHz / 20 +
        (p.specs.gpuSeries === "Integrated" ? 0 : 12);
      if (answers.priority === "mobilitas") score += mobility;
      else if (answers.priority === "performa") score += power;
      else score += (mobility + power) / 2;
      score += p.rating;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.p);
}

/* -------------------------------- SEO -------------------------------- */

export interface SeoMeta {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  canonicalPath: string;
}

/** Generator metadata SEO (dipakai di generateMetadata Next.js & pratinjau Admin). */
export function generateSeoMeta(
  product: Product,
  brandName?: string,
  storeName: string = STORE_NAME,
): SeoMeta {
  const price = formatRupiah(startingPrice(product));
  const title =
    product.meta.title?.trim() ||
    `${product.name} — Harga mulai ${price} | ${storeName}`;
  const fallbackDescription = `Beli ${product.name}${brandName ? ` dari ${brandName}` : ""} di ${storeName}. ${product.specs.cpu}, ${product.specs.gpu}, layar ${formatNumber(product.specs.displaySizeInch, 1)}" ${product.specs.refreshRateHz}Hz. Garansi resmi 2 tahun.`;
  const description = (product.meta.description?.trim() || fallbackDescription).slice(0, 160);
  return {
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    canonicalPath: `/produk/${product.slug}`,
  };
}

/* ------------------------------- Export ------------------------------- */

export const SCHEMA_VERSION = "1.0.0";

export function buildExportPayload(
  data: Omit<CmsExportPayload, "schemaVersion" | "exportedAt">,
  exportedAt = new Date().toISOString(),
): CmsExportPayload {
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt,
    brands: data.brands,
    categories: data.categories,
    products: data.products,
    reviews: data.reviews,
    coupons: data.coupons,
    orders: data.orders,
    siteSettings: data.siteSettings,
  };
}

/** Validasi ketat berbasis Zod untuk berkas Import JSON. */
export function isCmsPayload(value: unknown): value is CmsExportPayload {
  return validateCmsImportPayload(value).ok;
}

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
