import type { Payload } from "payload";

import { variantLabel } from "@/lib/format";
import type {
  Brand,
  Category,
  CmsExportPayload,
  Coupon,
  CpuSeries,
  GpuSeries,
  MediaItem,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductFaq,
  ProductVariant,
  PublishStatus,
  Review,
  SiteSettings,
  StoreFaq,
  TrustItem,
} from "@/types/cms";

type GenericDoc = Record<string, unknown>;

export function extractRelationId(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  if (value && typeof value === "object" && "id" in value) {
    const id = (value as { id: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return String(id);
  }
  return "";
}

function asIso(value: unknown): string {
  if (typeof value === "string" && value.length > 0) return value;
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

export function mapBrand(doc: GenericDoc): Brand {
  const description = typeof doc.description === "string" && doc.description ? doc.description : undefined;
  return {
    id: String(doc.id ?? ""),
    name: String(doc.name ?? ""),
    slug: String(doc.slug ?? ""),
    ...(description ? { description } : {}),
    createdAt: asIso(doc.createdAt),
    updatedAt: asIso(doc.updatedAt),
  };
}

export function mapCategory(doc: GenericDoc): Category {
  const description = typeof doc.description === "string" && doc.description ? doc.description : undefined;
  return {
    id: String(doc.id ?? ""),
    name: String(doc.name ?? ""),
    slug: String(doc.slug ?? ""),
    ...(description ? { description } : {}),
    order: Number(doc.order ?? 0),
    createdAt: asIso(doc.createdAt),
    updatedAt: asIso(doc.updatedAt),
  };
}

export function mapProduct(doc: GenericDoc): Product {
  const rawImages = Array.isArray(doc.images) ? (doc.images as GenericDoc[]) : [];
  const images: MediaItem[] = rawImages
    .map((row, idx) => {
      const mediaObj =
        row.media && typeof row.media === "object" ? (row.media as GenericDoc) : null;
      const mediaUrl = typeof mediaObj?.url === "string" ? mediaObj.url : "";
      const externalUrl = typeof row.externalUrl === "string" ? row.externalUrl : "";
      const url = mediaUrl || externalUrl;
      const alt =
        (typeof row.alt === "string" && row.alt.trim()) ||
        (typeof mediaObj?.alt === "string" && mediaObj.alt.trim()) ||
        String(doc.name ?? "");
      return {
        id: String(row.id ?? mediaObj?.id ?? `img-${idx + 1}`),
        url,
        alt,
      };
    })
    .filter((img) => img.url.length > 0);

  const rawSpecs = (doc.specs && typeof doc.specs === "object" ? doc.specs : {}) as GenericDoc;
  const rawPorts = Array.isArray(rawSpecs.ports) ? (rawSpecs.ports as unknown[]) : [];
  const ports = rawPorts
    .map((p) => {
      if (typeof p === "string") return p;
      if (p && typeof p === "object" && "label" in p) return String((p as { label: unknown }).label ?? "");
      return "";
    })
    .filter(Boolean);

  const rawVariants = Array.isArray(doc.variants) ? (doc.variants as GenericDoc[]) : [];
  const variants: ProductVariant[] = rawVariants.map((v, idx) => {
    const ramGB = Number(v.ramGB ?? 0);
    const storageGB = Number(v.storageGB ?? 0);
    const orig =
      typeof v.originalPrice === "number" && v.originalPrice > 0 ? v.originalPrice : undefined;
    return {
      id: String(v.id ?? `var-${idx + 1}`),
      sku: String(v.sku ?? ""),
      label:
        typeof v.label === "string" && v.label.trim()
          ? v.label
          : variantLabel(ramGB, storageGB),
      ramGB,
      storageGB,
      price: Number(v.price ?? 0),
      ...(orig !== undefined ? { originalPrice: orig } : {}),
      stock: Math.max(0, Math.floor(Number(v.stock ?? 0))),
    };
  });

  const rawFaqs = Array.isArray(doc.faqs) ? (doc.faqs as GenericDoc[]) : [];
  const faqs: ProductFaq[] = rawFaqs.map((f, idx) => ({
    id: String(f.id ?? `faq-${idx + 1}`),
    question: String(f.question ?? ""),
    answer: String(f.answer ?? ""),
  }));

  const rawMeta = (doc.meta && typeof doc.meta === "object" ? doc.meta : {}) as GenericDoc;
  const metaTitle = typeof rawMeta.title === "string" && rawMeta.title.trim() ? rawMeta.title : undefined;
  const metaDescription =
    typeof rawMeta.description === "string" && rawMeta.description.trim()
      ? rawMeta.description
      : undefined;

  const originalPrice =
    typeof doc.originalPrice === "number" && doc.originalPrice > 0 ? doc.originalPrice : undefined;
  const prices = variants.map((v) => v.price).filter((p) => p > 0);
  const basePrice =
    typeof doc.basePrice === "number" && doc.basePrice > 0
      ? doc.basePrice
      : prices.length > 0
        ? Math.min(...prices)
        : 0;

  return {
    id: String(doc.id ?? ""),
    slug: String(doc.slug ?? ""),
    name: String(doc.name ?? ""),
    brandId: extractRelationId(doc.brand),
    categoryId: extractRelationId(doc.category),
    tagline: String(doc.tagline ?? ""),
    description: String(doc.description ?? ""),
    status: (doc.status === "published" ? "published" : "draft") as PublishStatus,
    isFeatured: Boolean(doc.isFeatured),
    isNew: Boolean(doc.isNew),
    images,
    specs: {
      cpu: String(rawSpecs.cpu ?? ""),
      cpuSeries: String(rawSpecs.cpuSeries ?? "Intel Core Ultra") as CpuSeries,
      gpu: String(rawSpecs.gpu ?? ""),
      gpuSeries: String(rawSpecs.gpuSeries ?? "Integrated") as GpuSeries,
      displaySizeInch: Number(rawSpecs.displaySizeInch ?? 14),
      displayRes: String(rawSpecs.displayRes ?? ""),
      refreshRateHz: Number(rawSpecs.refreshRateHz ?? 60),
      weightKg: Number(rawSpecs.weightKg ?? 1.4),
      batteryWh: Number(rawSpecs.batteryWh ?? 60),
      os: String(rawSpecs.os ?? ""),
      ports,
    },
    variants,
    basePrice,
    ...(originalPrice !== undefined ? { originalPrice } : {}),
    rating: Number(doc.rating ?? 0),
    reviewCount: Number(doc.reviewCount ?? 0),
    faqs,
    meta: {
      ...(metaTitle ? { title: metaTitle } : {}),
      ...(metaDescription ? { description: metaDescription } : {}),
    },
    createdAt: asIso(doc.createdAt),
    updatedAt: asIso(doc.updatedAt),
  };
}

export function mapReview(doc: GenericDoc): Review {
  const clamped = Math.min(5, Math.max(1, Math.round(Number(doc.rating ?? 5)))) as Review["rating"];
  return {
    id: String(doc.id ?? ""),
    productId: extractRelationId(doc.product),
    authorName: String(doc.authorName ?? ""),
    rating: clamped,
    comment: String(doc.comment ?? ""),
    verified: Boolean(doc.verified),
    createdAt: asIso(doc.createdAt),
  };
}

export function mapCoupon(doc: GenericDoc): Coupon {
  const maxDiscount =
    typeof doc.maxDiscount === "number" && doc.maxDiscount > 0 ? doc.maxDiscount : undefined;
  const description =
    typeof doc.description === "string" && doc.description.trim() ? doc.description : undefined;
  return {
    id: String(doc.id ?? ""),
    code: String(doc.code ?? ""),
    type: doc.type === "percent" ? "percent" : "nominal",
    value: Number(doc.value ?? 0),
    minSpend: Number(doc.minSpend ?? 0),
    ...(maxDiscount !== undefined ? { maxDiscount } : {}),
    isActive: Boolean(doc.isActive),
    ...(description ? { description } : {}),
    createdAt: asIso(doc.createdAt),
    updatedAt: asIso(doc.updatedAt),
  };
}

export function mapOrder(doc: GenericDoc): Order {
  const customer = (doc.customer && typeof doc.customer === "object" ? doc.customer : {}) as GenericDoc;
  const shipping = (doc.shipping && typeof doc.shipping === "object" ? doc.shipping : {}) as GenericDoc;
  const rawItems = Array.isArray(doc.items) ? (doc.items as GenericDoc[]) : [];

  const items: OrderItem[] = rawItems.map((i) => ({
    productId: extractRelationId(i.product) || String(i.productIdSnapshot ?? ""),
    productSlug: String(i.productSlug ?? ""),
    productName: String(i.productName ?? ""),
    variantId: String(i.variantId ?? ""),
    variantLabel: String(i.variantLabel ?? ""),
    sku: String(i.sku ?? ""),
    unitPrice: Number(i.unitPrice ?? 0),
    quantity: Number(i.quantity ?? 1),
    imageUrl: String(i.imageUrl ?? ""),
  }));

  const notes = typeof customer.notes === "string" && customer.notes.trim() ? customer.notes : undefined;
  const trackingNumber =
    typeof shipping.trackingNumber === "string" && shipping.trackingNumber.trim()
      ? shipping.trackingNumber
      : undefined;
  const couponCode =
    typeof doc.couponCode === "string" && doc.couponCode.trim() ? doc.couponCode : undefined;

  return {
    id: String(doc.id ?? ""),
    orderCode: String(doc.orderCode ?? ""),
    status: String(doc.status ?? "pending") as OrderStatus,
    customer: {
      name: String(customer.name ?? ""),
      phone: String(customer.phone ?? ""),
      email: String(customer.email ?? ""),
      address: String(customer.address ?? ""),
      city: String(customer.city ?? ""),
      ...(notes ? { notes } : {}),
    },
    shipping: {
      courier: String(shipping.courier ?? ""),
      service: String(shipping.service ?? ""),
      cost: Number(shipping.cost ?? 0),
      ...(trackingNumber ? { trackingNumber } : {}),
    },
    paymentMethod: String(doc.paymentMethod ?? ""),
    items,
    ...(couponCode ? { couponCode } : {}),
    subtotal: Number(doc.subtotal ?? 0),
    discount: Number(doc.discount ?? 0),
    total: Number(doc.total ?? 0),
    createdAt: asIso(doc.createdAt),
    updatedAt: asIso(doc.updatedAt),
  };
}

export function mapSiteSettings(doc: GenericDoc): SiteSettings {
  const rawTrust = Array.isArray(doc.trustItems) ? (doc.trustItems as GenericDoc[]) : [];
  const trustItems: TrustItem[] = rawTrust.map((t, idx) => ({
    id: String(t.id ?? `trust-${idx + 1}`),
    title: String(t.title ?? ""),
    description: String(t.description ?? ""),
  }));
  const rawFaqs = Array.isArray(doc.storeFaqs) ? (doc.storeFaqs as GenericDoc[]) : [];
  const storeFaqs: StoreFaq[] = rawFaqs.map((f, idx) => ({
    id: String(f.id ?? `faq-${idx + 1}`),
    question: String(f.question ?? ""),
    answer: String(f.answer ?? ""),
  }));
  const brandName = String(doc.brandName || "FLAPTOP").trim() || "FLAPTOP";
  return {
    brandName,
    siteTitle: String(doc.siteTitle || `${brandName} — Toko Laptop Pilihan`),
    tagline: String(
      doc.tagline ?? "Toko laptop terkurasi dengan spesifikasi jujur dan garansi resmi.",
    ),
    metaDescription: String(
      doc.metaDescription ??
        `${brandName} menjual laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa dengan garansi resmi 2 tahun dan konsultasi spesifikasi gratis.`,
    ),
    whatsappNumber: String(doc.whatsappNumber ?? ""),
    whatsappMessage: String(doc.whatsappMessage ?? ""),
    businessEmail: String(doc.businessEmail ?? "admin@flaptop.store"),
    storeAddress: String(doc.storeAddress ?? ""),
    operatingHours: String(doc.operatingHours ?? ""),
    socialInstagram: String(doc.socialInstagram ?? ""),
    socialTiktok: String(doc.socialTiktok ?? ""),
    socialTokopedia: String(doc.socialTokopedia ?? ""),
    socialShopee: String(doc.socialShopee ?? ""),
    announcementText: String(doc.announcementText ?? ""),
    announcementActive: Boolean(doc.announcementActive),
    promoStrip: String(doc.promoStrip ?? ""),
    heroBadge: String(doc.heroBadge ?? ""),
    heroHeadline: String(doc.heroHeadline ?? ""),
    heroSubheadline: String(doc.heroSubheadline ?? ""),
    heroCtaLabel: String(doc.heroCtaLabel ?? ""),
    heroProductId: extractRelationId(doc.heroProduct),
    trustItems,
    footerDescription: String(
      doc.footerDescription ??
        "Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis sebelum membeli.",
    ),
    footerCopyright: String(
      doc.footerCopyright ?? `© 2026 ${brandName}. Toko laptop terkurasi dengan garansi resmi.`,
    ),
    storeFaqs,
    updatedAt: asIso(doc.updatedAt),
  };
}

export type CmsDataSnapshot = Omit<CmsExportPayload, "schemaVersion" | "exportedAt">;

/**
 * Ambil seluruh snapshot CMS dari Neon PostgreSQL melalui Payload Local API,
 * sudah dipetakan 1-ke-1 ke kontrak `src/types/cms.ts`.
 */
export async function fetchFullCmsSnapshot(payload: Payload): Promise<CmsDataSnapshot> {
  const [brandsRes, categoriesRes, productsRes, reviewsRes, couponsRes, ordersRes, settingsDoc] =
    await Promise.all([
      payload.find({ collection: "brands", limit: 200, pagination: false, depth: 0 }),
      payload.find({ collection: "categories", sort: "order", limit: 200, pagination: false, depth: 0 }),
      payload.find({ collection: "products", limit: 500, pagination: false, depth: 2 }),
      payload.find({ collection: "reviews", sort: "-createdAt", limit: 1000, pagination: false, depth: 0 }),
      payload.find({ collection: "coupons", limit: 200, pagination: false, depth: 0 }),
      payload.find({ collection: "orders", sort: "-createdAt", limit: 1000, pagination: false, depth: 0, overrideAccess: true }),
      payload.findGlobal({ slug: "site-settings", depth: 0 }),
    ]);

  return {
    brands: (brandsRes.docs as unknown as GenericDoc[]).map(mapBrand),
    categories: (categoriesRes.docs as unknown as GenericDoc[]).map(mapCategory),
    products: (productsRes.docs as unknown as GenericDoc[]).map(mapProduct),
    reviews: (reviewsRes.docs as unknown as GenericDoc[]).map(mapReview),
    coupons: (couponsRes.docs as unknown as GenericDoc[]).map(mapCoupon),
    orders: (ordersRes.docs as unknown as GenericDoc[]).map(mapOrder),
    siteSettings: mapSiteSettings(settingsDoc as unknown as GenericDoc),
  };
}
