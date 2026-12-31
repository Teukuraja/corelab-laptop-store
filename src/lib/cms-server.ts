import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getPayload, type Payload } from "payload";

import config from "@payload-config";
import { seedSiteSettings } from "@/data/seed-data";
import { checkCustomAdminAuth } from "@/lib/admin-auth";
import {
  fetchFullCmsSnapshot,
  mapBrand,
  mapCategory,
  mapCoupon,
  mapOrder,
  mapProduct,
  mapReview,
  mapSiteSettings,
  type CmsDataSnapshot,
} from "@/lib/cms-mapper";
import type { Order, Product, SiteSettings } from "@/types/cms";

type GenericDoc = Record<string, unknown>;

/** Header anti-cache untuk endpoint snapshot & order agar data selalu real-time dari Neon DB. */
export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
} as const;

export async function getPayloadClient(): Promise<Payload> {
  return getPayload({ config });
}

/** Ambil pengaturan situs dinamis dari Neon DB (fallback aman saat build/offline). */
export async function fetchSiteSettings(payload?: Payload): Promise<SiteSettings> {
  try {
    const p = payload ?? (await getPayloadClient());
    const doc = await p.findGlobal({ slug: "site-settings", depth: 0 });
    return mapSiteSettings(doc as unknown as GenericDoc);
  } catch {
    return seedSiteSettings;
  }
}

/** Snapshot publik untuk Storefront (tanpa data PII pesanan). */
export async function fetchStorefrontSnapshot(payload?: Payload): Promise<CmsDataSnapshot> {
  const p = payload ?? (await getPayloadClient());
  const [brandsRes, categoriesRes, productsRes, reviewsRes, couponsRes, settingsDoc] =
    await Promise.all([
      p.find({ collection: "brands", limit: 200, pagination: false, depth: 0 }),
      p.find({ collection: "categories", sort: "order", limit: 200, pagination: false, depth: 0 }),
      p.find({
        collection: "products",
        where: { status: { equals: "published" } },
        limit: 500,
        pagination: false,
        depth: 2,
      }),
      p.find({
        collection: "reviews",
        sort: "-createdAt",
        limit: 1000,
        pagination: false,
        depth: 0,
      }),
      p.find({ collection: "coupons", limit: 200, pagination: false, depth: 0 }),
      p.findGlobal({ slug: "site-settings", depth: 0 }),
    ]);

  return {
    brands: (brandsRes.docs as unknown as GenericDoc[]).map(mapBrand),
    categories: (categoriesRes.docs as unknown as GenericDoc[]).map(mapCategory),
    products: (productsRes.docs as unknown as GenericDoc[]).map(mapProduct),
    reviews: (reviewsRes.docs as unknown as GenericDoc[]).map(mapReview),
    coupons: (couponsRes.docs as unknown as GenericDoc[]).map(mapCoupon),
    orders: [],
    siteSettings: mapSiteSettings(settingsDoc as unknown as GenericDoc),
  };
}

/** Snapshot penuh untuk Custom Admin (/panel-flaptop/*) termasuk draft & orders. */
export async function fetchAdminSnapshot(payload?: Payload): Promise<CmsDataSnapshot> {
  const p = payload ?? (await getPayloadClient());
  return fetchFullCmsSnapshot(p);
}

/** Cari produk published berdasarkan slug (untuk SSR & generateMetadata). */
export async function findPublishedProductBySlug(
  slug: string,
  payload?: Payload,
): Promise<{ product: Product; brandName?: string } | null> {
  const p = payload ?? (await getPayloadClient());
  const res = await p.find({
    collection: "products",
    where: {
      and: [{ slug: { equals: slug } }, { status: { equals: "published" } }],
    },
    limit: 1,
    depth: 2,
  });
  const doc = res.docs[0] as unknown as GenericDoc | undefined;
  if (!doc) return null;
  const brandObj = doc.brand && typeof doc.brand === "object" ? (doc.brand as GenericDoc) : null;
  return {
    product: mapProduct(doc),
    brandName: typeof brandObj?.name === "string" ? brandObj.name : undefined,
  };
}

/** Cari 1 pesanan berdasarkan orderCode persis (case-insensitive) untuk /lacak-pesanan. */
export async function findOrderByCode(code: string, payload?: Payload): Promise<Order | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const p = payload ?? (await getPayloadClient());
  const res = await p.find({
    collection: "orders",
    where: { orderCode: { equals: normalized } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const doc = res.docs[0] as unknown as GenericDoc | undefined;
  return doc ? mapOrder(doc) : null;
}

/** Guard standar untuk semua Route Handler `/api/admin/*`. */
export async function assertAdminApiAuth(request: Request): Promise<NextResponse | null> {
  const auth = await checkCustomAdminAuth(request.headers);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "Akses admin memerlukan login (/panel-flaptop/login)." },
      { status: 401 },
    );
  }
  return null;
}

/** Parse numeric PostgreSQL ID aman dari string/number. */
export function toNumericId(raw: string | number): number | null {
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

/** Revalidasi seluruh halaman Storefront, layout metadata, & Custom Admin setelah mutasi DB. */
export function revalidateStoreAndAdmin(extraSlug?: string) {
  revalidatePath("/", "layout");
  revalidatePath("/cms", "layout");
  const paths = [
    "/",
    "/katalog",
    "/bandingkan",
    "/favorit",
    "/lacak-pesanan",
    "/panel-flaptop",
    "/panel-flaptop/produk",
    "/panel-flaptop/taksonomi",
    "/panel-flaptop/pesanan",
    "/panel-flaptop/ulasan",
    "/panel-flaptop/konten",
    "/panel-flaptop/akun",
    "/panel-flaptop/data",
  ];
  for (const p of paths) {
    revalidatePath(p);
  }
  if (extraSlug) {
    revalidatePath(`/produk/${extraSlug}`);
  }
}

export function apiError(err: unknown, fallback = "Terjadi kesalahan pada server."): NextResponse {
  if (err && typeof err === "object") {
    const e = err as { status?: number; message?: string; data?: { errors?: Array<{ message?: string }> } };
    const status = typeof e.status === "number" && e.status >= 400 && e.status < 600 ? e.status : 500;
    const nestedMsg = e.data?.errors?.[0]?.message;
    const message = nestedMsg || e.message || fallback;
    return NextResponse.json({ error: message }, { status });
  }
  return NextResponse.json({ error: fallback }, { status: 500 });
}
