import { describe, expect, it } from "vitest";

import { createSeedData } from "@/data/seed-data";
import {
  buildCompareRows,
  buildExportPayload,
  currentOrderYear,
  evaluateCoupon,
  filterProducts,
  formatRupiah,
  isCmsPayload,
  nextOrderCode,
  shippingCost,
  sortProducts,
  startingPrice,
} from "@/lib/format";

const data = createSeedData();
const lookups = { brands: data.brands, categories: data.categories };

describe("format Rupiah", () => {
  it("memformat 18999000 menjadi Rp 18.999.000", () => {
    expect(formatRupiah(18_999_000)).toBe("Rp 18.999.000");
  });
});

describe("data awal", () => {
  it("berisi 12 laptop, 6 merek, 5 kategori, 2 kupon, 4 pesanan", () => {
    expect(data.products).toHaveLength(12);
    expect(data.brands).toHaveLength(6);
    expect(data.categories).toHaveLength(5);
    expect(data.coupons.map((c) => c.code)).toEqual(["HEMAT500", "CORE10"]);
    expect(data.orders.map((o) => o.orderCode)).toContain("CL-2026-1001");
    expect(data.orders).toHaveLength(4);
  });
  it("lolos pemeriksaan bentuk export/import berbasis Zod", () => {
    expect(isCmsPayload(buildExportPayload(data))).toBe(true);
    expect(isCmsPayload({ products: [] })).toBe(false);
  });
});

describe("kupon", () => {
  it("HEMAT500 memotong Rp 500.000", () => {
    const r = evaluateCoupon("hemat500", data.coupons, 20_000_000);
    expect(r.ok).toBe(true);
    expect(r.discount).toBe(500_000);
  });
  it("CORE10 memberi diskon 10% dengan batas maksimal", () => {
    expect(evaluateCoupon("CORE10", data.coupons, 16_000_000).discount).toBe(1_600_000);
    expect(evaluateCoupon("CORE10", data.coupons, 40_000_000).discount).toBe(2_500_000);
  });
  it("menolak kode tak dikenal, kupon nonaktif, dan belanja di bawah minimal", () => {
    expect(evaluateCoupon("ASAL", data.coupons, 20_000_000).ok).toBe(false);
    expect(evaluateCoupon("HEMAT500", data.coupons, 9_000_000).ok).toBe(false);
    const inactive = data.coupons.map((c) => ({ ...c, isActive: false }));
    expect(evaluateCoupon("HEMAT500", inactive, 20_000_000).ok).toBe(false);
  });
});

describe("katalog", () => {
  it("hanya menampilkan produk published", () => {
    const products = data.products.map((p, i) => (i === 0 ? { ...p, status: "draft" as const } : p));
    expect(filterProducts(products, {}, lookups)).toHaveLength(11);
  });
  it("menyaring berdasarkan kategori, GPU, RAM, dan stok", () => {
    const gaming = filterProducts(data.products, { kategori: ["gaming"] }, lookups);
    expect(gaming.map((p) => p.slug).sort()).toEqual(
      ["legion-pro-5i", "msi-katana-15", "rog-zephyrus-g14"].sort(),
    );
    expect(filterProducts(data.products, { gpu: ["RTX 4070"] }, lookups)).toHaveLength(2);
    expect(
      filterProducts(data.products, { ram: [8] }, lookups).every((p) =>
        p.variants.some((v) => v.ramGB === 8),
      ),
    ).toBe(true);
    const emptied = data.products.map((p, i) =>
      i === 0 ? { ...p, variants: p.variants.map((v) => ({ ...v, stock: 0 })) } : p,
    );
    expect(filterProducts(emptied, { stok: true }, lookups)).toHaveLength(11);
  });
  it("mengurutkan harga terendah lebih dulu", () => {
    const sorted = sortProducts(data.products, "harga-terendah");
    expect(sorted[0]?.slug).toBe("ideapad-slim-5");
    expect(startingPrice(sorted[0]!)).toBeLessThanOrEqual(startingPrice(sorted[1]!));
  });
});

describe("perbandingan", () => {
  it("menandai harga lebih murah, bobot lebih ringan, dan refresh rate lebih tinggi", () => {
    const air = data.products.find((p) => p.slug === "macbook-air-13-m3")!;
    const legion = data.products.find((p) => p.slug === "legion-pro-5i")!;
    const rows = buildCompareRows([air, legion]);
    const winners = (key: string) => rows.find((r) => r.key === key)?.winners;
    expect(winners("harga")).toEqual([0]);
    expect(winners("berat")).toEqual([0]);
    expect(winners("refresh")).toEqual([1]);
    expect(winners("ram")).toEqual([1]);
    expect(winners("storage")).toEqual([1]);
    expect(winners("cpu")).toEqual([]);
  });
  it("tidak menandai apa pun bila nilainya sama", () => {
    const air = data.products[0]!;
    expect(buildCompareRows([air, air]).every((r) => r.winners.length === 0)).toBe(true);
  });
});

describe("pesanan", () => {
  it("membuat kode berikutnya FL-{TAHUN_SEKARANG}-1005 secara dinamis", () => {
    expect(nextOrderCode(data.orders, 2027)).toBe("FL-2027-1005");
    expect(nextOrderCode(data.orders)).toBe(`FL-${currentOrderYear()}-1005`);
  });
  it("gratis ongkir di atas Rp 15.000.000", () => {
    expect(shippingCost(15_000_000, 85_000)).toBe(0);
    expect(shippingCost(14_999_000, 85_000)).toBe(85_000);
  });
});
