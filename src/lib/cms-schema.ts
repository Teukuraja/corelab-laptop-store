import { z } from "zod";

import { CPU_SERIES, GPU_SERIES, ORDER_STATUSES } from "@/lib/store-config";
import type { CmsExportPayload, Product, Review } from "@/types/cms";

/** Batas aman ukuran berkas Import JSON (5 MB). */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const SUPPORTED_SCHEMA_MAJOR = "1";

const isoDateSchema = z
  .string()
  .trim()
  .min(1, "Tanggal wajib diisi.")
  .refine((val) => !Number.isNaN(Date.parse(val)), "Format tanggal ISO tidak valid.");

const safeImageUrlSchema = z
  .string()
  .trim()
  .refine(
    (url) =>
      url === "" ||
      url.startsWith("/") ||
      url.startsWith("https://") ||
      url.startsWith("http://"),
    "URL gambar harus diawali https://, http://, atau path relatif /.",
  );

const mediaItemSchema = z.object({
  id: z.string().trim().min(1, "ID media wajib diisi."),
  url: safeImageUrlSchema.refine((u) => u.length > 0, "URL gambar wajib diisi."),
  alt: z.string(),
});

const brandSchema = z.object({
  id: z.string().trim().min(1, "ID merek wajib diisi."),
  name: z.string().trim().min(1, "Nama merek wajib diisi."),
  slug: z.string().trim().min(1, "Slug merek wajib diisi."),
  description: z.string().optional(),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

const categorySchema = z.object({
  id: z.string().trim().min(1, "ID kategori wajib diisi."),
  name: z.string().trim().min(1, "Nama kategori wajib diisi."),
  slug: z.string().trim().min(1, "Slug kategori wajib diisi."),
  description: z.string().optional(),
  order: z.number().finite().int().min(0, "Urutan kategori harus >= 0."),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

const productSpecsSchema = z.object({
  cpu: z.string().trim().min(1, "CPU wajib diisi."),
  cpuSeries: z.enum(CPU_SERIES),
  gpu: z.string().trim().min(1, "GPU wajib diisi."),
  gpuSeries: z.enum(GPU_SERIES),
  displaySizeInch: z.number().finite().positive("Ukuran layar harus > 0."),
  displayRes: z.string().trim().min(1, "Resolusi layar wajib diisi."),
  refreshRateHz: z.number().finite().int().positive("Refresh rate harus > 0."),
  weightKg: z.number().finite().positive("Berat laptop harus > 0."),
  batteryWh: z.number().finite().positive("Kapasitas baterai harus > 0."),
  os: z.string().trim().min(1, "Sistem operasi wajib diisi."),
  ports: z.array(z.string()),
});

const productVariantSchema = z.object({
  id: z.string().trim().min(1, "ID varian wajib diisi."),
  sku: z.string().trim().min(1, "SKU varian wajib diisi."),
  label: z.string(),
  ramGB: z.number().finite().int().positive("RAM harus > 0."),
  storageGB: z.number().finite().int().positive("Storage harus > 0."),
  price: z.number().finite().positive("Harga varian harus > 0."),
  originalPrice: z.number().finite().positive().optional(),
  stock: z.number().finite().int().min(0, "Stok varian tidak boleh negatif."),
});

const productFaqSchema = z.object({
  id: z.string().trim().min(1),
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
});

const productMetaSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
});

const productSchema = z.object({
  id: z.string().trim().min(1, "ID produk wajib diisi."),
  slug: z.string().trim().min(1, "Slug produk wajib diisi."),
  name: z.string().trim().min(1, "Nama produk wajib diisi."),
  brandId: z.string().trim().min(1, "brandId produk wajib diisi."),
  categoryId: z.string().trim().min(1, "categoryId produk wajib diisi."),
  tagline: z.string(),
  description: z.string(),
  status: z.enum(["published", "draft"]),
  isFeatured: z.boolean(),
  isNew: z.boolean(),
  images: z.array(mediaItemSchema),
  specs: productSpecsSchema,
  variants: z.array(productVariantSchema).min(1, "Produk wajib memiliki minimal 1 varian."),
  basePrice: z.number().finite().min(0),
  originalPrice: z.number().finite().positive().optional(),
  rating: z.number().finite().min(0).max(5),
  reviewCount: z.number().finite().int().min(0),
  faqs: z.array(productFaqSchema),
  meta: productMetaSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

const reviewSchema = z.object({
  id: z.string().trim().min(1, "ID ulasan wajib diisi."),
  productId: z.string().trim().min(1, "productId ulasan wajib diisi."),
  authorName: z.string().trim().min(1, "Nama penulis ulasan wajib diisi."),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  comment: z.string().trim().min(1, "Komentar ulasan wajib diisi."),
  verified: z.boolean(),
  createdAt: isoDateSchema,
});

const couponSchema = z
  .object({
    id: z.string().trim().min(1, "ID kupon wajib diisi."),
    code: z.string().trim().min(1, "Kode kupon wajib diisi."),
    type: z.enum(["nominal", "percent"]),
    value: z.number().finite().positive("Nilai kupon harus > 0."),
    minSpend: z.number().finite().min(0, "Minimal belanja tidak boleh negatif."),
    maxDiscount: z.number().finite().positive().optional(),
    isActive: z.boolean(),
    description: z.string().optional(),
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
  })
  .superRefine((coupon, ctx) => {
    if (coupon.type === "percent" && coupon.value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Diskon persen tidak boleh lebih dari 100%.",
      });
    }
  });

const orderItemSchema = z.object({
  productId: z.string().trim().min(1),
  productSlug: z.string().trim().min(1),
  productName: z.string().trim().min(1),
  variantId: z.string().trim().min(1),
  variantLabel: z.string().trim().min(1),
  sku: z.string().trim().min(1),
  unitPrice: z.number().finite().min(0),
  quantity: z.number().finite().int().min(1),
  imageUrl: safeImageUrlSchema,
});

const orderSchema = z.object({
  id: z.string().trim().min(1, "ID pesanan wajib diisi."),
  orderCode: z.string().trim().min(1, "Kode pesanan wajib diisi."),
  status: z.enum(ORDER_STATUSES),
  customer: z.object({
    name: z.string().trim().min(1),
    phone: z.string().trim().min(1),
    email: z.string().trim().email("Email pelanggan tidak valid."),
    address: z.string().trim().min(1),
    city: z.string().trim().min(1),
    notes: z.string().optional(),
  }),
  shipping: z.object({
    courier: z.string().trim().min(1),
    service: z.string().trim().min(1),
    cost: z.number().finite().min(0),
    trackingNumber: z.string().optional(),
  }),
  paymentMethod: z.string().trim().min(1),
  items: z.array(orderItemSchema).min(1, "Pesanan wajib memiliki minimal 1 item."),
  couponCode: z.string().optional(),
  subtotal: z.number().finite().min(0),
  discount: z.number().finite().min(0),
  total: z.number().finite().min(0),
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

const trustItemSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  description: z.string(),
});

const storeFaqSchema = z.object({
  id: z.string().trim().min(1),
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
});

const optionalSafeUrlSchema = z
  .string()
  .trim()
  .refine(
    (u) => u === "" || u.startsWith("https://") || u.startsWith("http://"),
    "Tautan sosial media harus diawali https:// atau http://.",
  );

const siteSettingsSchema = z.object({
  brandName: z.string().trim().min(1).default("FLAPTOP"),
  siteTitle: z.string().trim().min(1).default("FLAPTOP — Toko Laptop Pilihan"),
  tagline: z.string().default("Toko laptop terkurasi dengan spesifikasi jujur dan garansi resmi."),
  metaDescription: z
    .string()
    .default(
      "FLAPTOP menjual laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa dengan garansi resmi 2 tahun dan konsultasi spesifikasi gratis.",
    ),
  whatsappNumber: z.string().default(""),
  whatsappMessage: z.string().default(""),
  businessEmail: z.string().default("admin@flaptop.store"),
  storeAddress: z.string().default(""),
  operatingHours: z.string().default(""),
  socialInstagram: optionalSafeUrlSchema.default(""),
  socialTiktok: optionalSafeUrlSchema.default(""),
  socialTokopedia: optionalSafeUrlSchema.default(""),
  socialShopee: optionalSafeUrlSchema.default(""),
  announcementText: z.string(),
  announcementActive: z.boolean(),
  promoStrip: z.string(),
  heroBadge: z.string(),
  heroHeadline: z.string().trim().min(1, "Headline hero wajib diisi."),
  heroSubheadline: z.string(),
  heroCtaLabel: z.string(),
  heroProductId: z.string(),
  trustItems: z.array(trustItemSchema),
  footerDescription: z
    .string()
    .default(
      "Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis sebelum membeli.",
    ),
  footerCopyright: z
    .string()
    .default("© 2026 FLAPTOP. Toko laptop terkurasi dengan garansi resmi."),
  storeFaqs: z.array(storeFaqSchema).default([]),
  updatedAt: isoDateSchema,
});

/**
 * Skema Zod ketat untuk Import JSON (/panel-flaptop/data & /api/admin/import).
 * Memastikan seluruh tipe, enum, tanggal ISO, keunikan ID/slug/SKU/kode,
 * dan integritas relasi antar-koleksi valid sebelum menulis ke PostgreSQL.
 */
export const cmsImportPayloadSchema = z
  .object({
    schemaVersion: z
      .string()
      .trim()
      .regex(/^\d+\.\d+\.\d+$/, "schemaVersion harus berformat SemVer (mis. 1.0.0).")
      .refine(
        (v) => v.split(".")[0] === SUPPORTED_SCHEMA_MAJOR,
        `Versi skema tidak didukung. Hanya versi ${SUPPORTED_SCHEMA_MAJOR}.x.x yang didukung.`,
      ),
    exportedAt: isoDateSchema,
    brands: z.array(brandSchema),
    categories: z.array(categorySchema),
    products: z.array(productSchema),
    reviews: z.array(reviewSchema),
    coupons: z.array(couponSchema),
    orders: z.array(orderSchema),
    siteSettings: siteSettingsSchema,
  })
  .superRefine((data, ctx) => {
    const checkUnique = (items: { key: string; index: number }[], pathRoot: string, field: string) => {
      const seen = new Set<string>();
      for (const { key, index } of items) {
        if (seen.has(key)) {
          ctx.addIssue({
            code: "custom",
            path: [pathRoot, index, field],
            message: `Nilai duplikat "${key}" pada ${pathRoot}.${field}.`,
          });
        }
        seen.add(key);
      }
    };

    checkUnique(
      data.brands.map((b, i) => ({ key: b.id, index: i })),
      "brands",
      "id",
    );
    checkUnique(
      data.brands.map((b, i) => ({ key: b.slug.toLowerCase(), index: i })),
      "brands",
      "slug",
    );
    checkUnique(
      data.categories.map((c, i) => ({ key: c.id, index: i })),
      "categories",
      "id",
    );
    checkUnique(
      data.categories.map((c, i) => ({ key: c.slug.toLowerCase(), index: i })),
      "categories",
      "slug",
    );
    checkUnique(
      data.products.map((p, i) => ({ key: p.id, index: i })),
      "products",
      "id",
    );
    checkUnique(
      data.products.map((p, i) => ({ key: p.slug.toLowerCase(), index: i })),
      "products",
      "slug",
    );
    checkUnique(
      data.coupons.map((c, i) => ({ key: c.code.toUpperCase(), index: i })),
      "coupons",
      "code",
    );
    checkUnique(
      data.orders.map((o, i) => ({ key: o.orderCode.toUpperCase(), index: i })),
      "orders",
      "orderCode",
    );

    const brandIds = new Set(data.brands.map((b) => b.id));
    const categoryIds = new Set(data.categories.map((c) => c.id));
    const productIds = new Set(data.products.map((p) => p.id));
    const seenSkus = new Set<string>();

    data.products.forEach((p, pi) => {
      if (!brandIds.has(p.brandId)) {
        ctx.addIssue({
          code: "custom",
          path: ["products", pi, "brandId"],
          message: `brandId "${p.brandId}" tidak ditemukan di koleksi brands.`,
        });
      }
      if (!categoryIds.has(p.categoryId)) {
        ctx.addIssue({
          code: "custom",
          path: ["products", pi, "categoryId"],
          message: `categoryId "${p.categoryId}" tidak ditemukan di koleksi categories.`,
        });
      }
      p.variants.forEach((v, vi) => {
        const sku = v.sku.toUpperCase();
        if (seenSkus.has(sku)) {
          ctx.addIssue({
            code: "custom",
            path: ["products", pi, "variants", vi, "sku"],
            message: `SKU duplikat "${sku}" ditemukan di katalog.`,
          });
        }
        seenSkus.add(sku);
      });
    });

    data.reviews.forEach((r, ri) => {
      if (!productIds.has(r.productId)) {
        ctx.addIssue({
          code: "custom",
          path: ["reviews", ri, "productId"],
          message: `productId "${r.productId}" pada ulasan tidak ditemukan di koleksi products.`,
        });
      }
    });
  });

export interface CmsImportValidationResult {
  ok: boolean;
  data?: CmsExportPayload;
  errors: string[];
  warnings: string[];
}

function formatStorageInline(gb: number): string {
  if (gb >= 1024) {
    const tb = gb / 1024;
    return `${gb % 1024 === 0 ? tb.toFixed(0) : tb.toFixed(1).replace(".", ",")}TB`;
  }
  return `${gb}GB`;
}

function normalizeImportedProduct(product: Product, reviews: Review[]): Product {
  const variants = product.variants.map((v) => ({
    ...v,
    sku: v.sku.trim().toUpperCase(),
    label: `${v.ramGB}GB / ${formatStorageInline(v.storageGB)}`,
    price: Math.round(v.price),
    stock: Math.max(0, Math.floor(v.stock)),
  }));
  const ownReviews = reviews.filter((r) => r.productId === product.id);
  const rating =
    ownReviews.length > 0
      ? Math.round((ownReviews.reduce((sum, r) => sum + r.rating, 0) / ownReviews.length) * 10) / 10
      : 0;
  return {
    ...product,
    variants,
    basePrice: Math.min(...variants.map((v) => v.price)),
    rating,
    reviewCount: ownReviews.length,
  };
}

/**
 * Validasi penuh + normalisasi + deteksi peringatan non-blocking (mis. URL gambar path relatif non-CDN).
 */
export function validateCmsImportPayload(raw: unknown): CmsImportValidationResult {
  const parsed = cmsImportPayloadSchema.safeParse(raw);
  if (!parsed.success) {
    const errors = parsed.error.issues.slice(0, 12).map((issue) => {
      const pathStr = issue.path.length > 0 ? `${issue.path.join(".")}: ` : "";
      return `${pathStr}${issue.message}`;
    });
    return { ok: false, errors, warnings: [] };
  }

  const warnings: string[] = [];
  const data = parsed.data;
  const productIds = new Set(data.products.map((p) => p.id));

  if (data.siteSettings.heroProductId && !productIds.has(data.siteSettings.heroProductId)) {
    warnings.push(
      `heroProductId "${data.siteSettings.heroProductId}" tidak ditemukan di produk; hero akan fallback ke produk unggulan pertama.`,
    );
  }

  const relativeImgCount = data.products
    .flatMap((p) => p.images)
    .filter((img) => img.url.startsWith("/") && !img.url.startsWith("/api/media/")).length;
  if (relativeImgCount > 0) {
    warnings.push(
      `Terdapat ${relativeImgCount} URL gambar lokal/relatif non-CDN. Unggah foto ke Media (Vercel Blob) agar tampil di produksi.`,
    );
  }

  const normalized: CmsExportPayload = {
    ...data,
    coupons: data.coupons.map((c) => ({
      ...c,
      code: c.code.trim().toUpperCase().replace(/\s+/g, ""),
    })),
    products: data.products.map((p) => normalizeImportedProduct(p, data.reviews)),
  };

  return { ok: true, data: normalized, errors: [], warnings };
}
