import { describe, expect, it } from "vitest";

import { createSeedData } from "@/data/seed-data";
import { validateCmsImportPayload } from "@/lib/cms-schema";
import { buildExportPayload } from "@/lib/format";

function validPayload() {
  return buildExportPayload(createSeedData());
}

describe("validateCmsImportPayload (Zod ketat)", () => {
  it("menerima payload valid dan menghitung ulang basePrice, rating, reviewCount", () => {
    const payload = validPayload();
    payload.products[0]!.basePrice = 999_999_999;
    payload.products[0]!.rating = 1;
    payload.products[0]!.reviewCount = 99;

    const result = validateCmsImportPayload(payload);
    expect(result.ok).toBe(true);
    expect(result.data?.products[0]?.basePrice).toBe(18_999_000);
    expect(result.data?.products[0]?.reviewCount).toBe(3);
    expect(result.data?.products[0]?.rating).toBe(4.7);
  });

  it("menolak siteSettings berbentuk array atau objek kosong (perbaikan bug Tahap 1)", () => {
    const asArray = { ...validPayload(), siteSettings: [] };
    const asEmpty = { ...validPayload(), siteSettings: {} };
    expect(validateCmsImportPayload(asArray).ok).toBe(false);
    expect(validateCmsImportPayload(asEmpty).ok).toBe(false);
  });

  it("menolak tanggal ISO tidak valid pada order (mencegah RangeError Dashboard)", () => {
    const payload = validPayload();
    payload.orders[0]!.createdAt = "bukan-tanggal";
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes("orders.0.createdAt"))).toBe(true);
  });

  it("menolak kupon persen > 100", () => {
    const payload = validPayload();
    payload.coupons[1]!.value = 150;
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes("100%"))).toBe(true);
  });

  it("menolak relasi produk (brandId / categoryId) atau ulasan yang tidak ada", () => {
    const payload = validPayload();
    payload.products[0]!.brandId = "brand-hilang";
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes("brandId"))).toBe(true);

    const payload2 = validPayload();
    payload2.reviews[0]!.productId = "prod-hilang";
    const res2 = validateCmsImportPayload(payload2);
    expect(res2.ok).toBe(false);
    expect(res2.errors.some((e) => e.includes("productId"))).toBe(true);
  });

  it("menolak SKU duplikat lintas produk", () => {
    const payload = validPayload();
    payload.products[1]!.variants[0]!.sku = payload.products[0]!.variants[0]!.sku;
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(false);
    expect(res.errors.some((e) => e.includes("SKU duplikat"))).toBe(true);
  });

  it("memblokir skema URL berbahaya (javascript:) pada gambar produk", () => {
    const payload = validPayload();
    payload.products[0]!.images[0]!.url = "javascript:alert(1)";
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(false);
  });

  it("memberi peringatan non-blocking jika masih ada URL gambar relatif non-CDN", () => {
    const payload = validPayload();
    payload.products[0]!.images[0]!.url = "/seed-assets/products/test.jpg";
    const res = validateCmsImportPayload(payload);
    expect(res.ok).toBe(true);
    expect(res.warnings.some((w) => w.includes("non-CDN"))).toBe(true);
  });
});
