/**
 * CMS data contract. Mirrors the Payload CMS collections 1-to-1;
 * seed data, UI, mapper, and JSON export/import rely on these exact fields.
 */
export type PublishStatus = "published" | "draft";

export type OrderStatus =
  | "pending" // Menunggu Pembayaran
  | "processing" // Diproses
  | "shipped" // Dikirim
  | "completed" // Selesai
  | "cancelled"; // Dibatalkan

export type CpuSeries = "Apple M-Series" | "Intel Core Ultra" | "Intel Core i7/i9" | "AMD Ryzen";

export type GpuSeries = "Integrated" | "RTX 4050" | "RTX 4060" | "RTX 4070";

export interface MediaItem {
  id: string;
  url: string;
  alt: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductSpecs {
  cpu: string;
  cpuSeries: CpuSeries;
  gpu: string;
  gpuSeries: GpuSeries;
  displaySizeInch: number;
  displayRes: string;
  refreshRateHz: number;
  weightKg: number;
  batteryWh: number;
  os: string;
  ports: string[];
}

export interface ProductVariant {
  id: string;
  sku: string;
  label: string; // e.g. "16GB / 512GB"
  ramGB: number; // e.g. 16
  storageGB: number; // e.g. 512, 1024, 2048
  price: number; // IDR integer
  originalPrice?: number; // optional strike-through price
  stock: number;
}

export interface ProductFaq {
  id: string;
  question: string;
  answer: string;
}

export interface ProductMeta {
  title?: string;
  description?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  categoryId: string;
  tagline: string;
  description: string;
  status: PublishStatus;
  isFeatured: boolean;
  isNew: boolean;
  images: MediaItem[];
  specs: ProductSpecs;
  variants: ProductVariant[];
  basePrice: number; // synced to lowest variant price on save
  originalPrice?: number; // optional product-level discount badge
  rating: number;
  reviewCount: number;
  faqs: ProductFaq[];
  meta: ProductMeta;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  authorName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  verified: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: "nominal" | "percent";
  value: number; // e.g. 500000 or 10
  minSpend: number;
  maxDiscount?: number; // optional cap for percent coupons
  isActive: boolean;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  orderCode: string; // CL-2026-XXXX
  status: OrderStatus;
  customer: {
    name: string;
    phone: string;
    email: string;
    address: string;
    city: string;
    notes?: string;
  };
  shipping: {
    courier: string;
    service: string;
    cost: number;
    trackingNumber?: string;
  };
  paymentMethod: string;
  items: OrderItem[];
  couponCode?: string;
  subtotal: number;
  discount: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrustItem {
  id: string;
  title: string;
  description: string;
}

export interface StoreFaq {
  id: string;
  question: string;
  answer: string;
}

export interface SiteSettings {
  // Identitas & SEO
  brandName: string;
  siteTitle: string;
  tagline: string;
  metaDescription: string;
  // Kontak & Sosial Media
  whatsappNumber: string;
  whatsappMessage: string;
  businessEmail: string;
  storeAddress: string;
  operatingHours: string;
  socialInstagram: string;
  socialTiktok: string;
  socialTokopedia: string;
  socialShopee: string;
  // Konten Beranda, Promo & Footer
  announcementText: string;
  announcementActive: boolean;
  promoStrip: string;
  heroBadge: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaLabel: string;
  heroProductId: string;
  trustItems: TrustItem[];
  footerDescription: string;
  footerCopyright: string;
  // FAQ Toko
  storeFaqs: StoreFaq[];
  updatedAt: string;
}

export interface CmsExportPayload {
  schemaVersion: string;
  exportedAt: string;
  brands: Brand[];
  categories: Category[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  orders: Order[];
  siteSettings: SiteSettings;
}

/** Storefront-only state (not part of the CMS export). */
export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export type ThemeMode = "dark" | "light";
