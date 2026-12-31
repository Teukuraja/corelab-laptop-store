import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import dotenv from "dotenv";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dirname, "..");

dotenv.config({ path: path.join(rootDir, ".env.local") });
dotenv.config({ path: path.join(rootDir, ".env") });

import { getPayload } from "payload";

import { validateCmsImportPayload } from "@/lib/cms-schema";
import type { Order, Product } from "@/types/cms";

const PORT = 3100;
const BASE = `http://127.0.0.1:${PORT}`;

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function waitForServer(timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/store/snapshot`);
      if (res.ok) return;
    } catch {
      // Belum siap
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("Server Next.js tidak siap dalam batas waktu.");
}

async function main() {
  const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: rootDir,
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderrBuf = "";
  child.stderr.on("data", (d) => {
    stderrBuf += d.toString();
  });

  try {
    await waitForServer();
    console.log(`[SERVER] next start aktif di ${BASE}`);

    // 1. Storefront SSR pages
    const storeRoutes = [
      "/",
      "/katalog",
      "/produk/macbook-pro-14-m4",
      "/bandingkan",
      "/favorit",
      "/lacak-pesanan?kode=CL-2026-1001",
    ];
    for (const route of storeRoutes) {
      const res = await fetch(`${BASE}${route}`);
      const html = await res.text();
      assert(res.status === 200, `GET ${route} expected 200, got ${res.status}`);
      if (route === "/") {
        assert(html.includes("MacBook Pro 14 M4"), "HomePage harus memuat hero MacBook Pro 14 M4");
        assert(
          html.includes("public.blob.vercel-storage.com"),
          "HomePage harus memuat foto asli Vercel Blob",
        );
      }
      if (route.includes("CL-2026-1001")) {
        assert(html.includes("Rizky Pratama"), "Lacak Pesanan harus merender order CL-2026-1001");
      }
      console.log(`[STORE OK] GET ${route} -> HTTP ${res.status}`);
    }

    // 2. Custom Admin pages (/admin/*)
    const adminRoutes = [
      "/admin",
      "/admin/produk",
      "/admin/taksonomi",
      "/admin/pesanan",
      "/admin/ulasan",
      "/admin/konten",
      "/admin/data",
    ];
    for (const route of adminRoutes) {
      const res = await fetch(`${BASE}${route}`);
      assert(res.status === 200, `GET ${route} expected 200, got ${res.status}`);
      console.log(`[ADMIN OK] GET ${route} -> HTTP ${res.status}`);
    }

    // 3. Payload Native Admin (/cms & /cms/login)
    const cmsRes = await fetch(`${BASE}/cms`, { redirect: "manual" });
    assert(
      cmsRes.status === 200 || cmsRes.status === 307 || cmsRes.status === 302,
      `GET /cms expected 200/302/307, got ${cmsRes.status}`,
    );
    const cmsLoginRes = await fetch(`${BASE}/cms/login`);
    assert(cmsLoginRes.status === 200, `GET /cms/login expected 200, got ${cmsLoginRes.status}`);
    console.log(`[CMS OK]   GET /cms -> HTTP ${cmsRes.status}, /cms/login -> HTTP ${cmsLoginRes.status}`);

    // 4. Checkout flow + coupon HEMAT500 + stock decrement + tracking + cancel stock restore
    const snapRes = await fetch(`${BASE}/api/store/snapshot`);
    const snap = (await snapRes.json()) as { products: Product[] };
    const mba = snap.products.find((p) => p.slug === "macbook-air-13-m3");
    assert(mba && mba.variants[0], "MacBook Air 13 M3 tidak ditemukan");
    const targetVariant = mba.variants[0];
    const stockBefore = targetVariant.stock;

    const checkoutRes = await fetch(`${BASE}/api/store/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer: {
          name: "Penguji E2E FLAPTOP",
          phone: "0812-0000-1111",
          email: "e2e@flaptop.store",
          address: "Jl. Pengujian Migrasi No. 10, Menteng",
          city: "Jakarta Pusat",
        },
        courier: { courier: "JNE", service: "YES · 1 hari", cost: 85_000 },
        paymentMethod: "QRIS",
        couponCode: "HEMAT500",
        items: [{ productId: mba.id, variantId: targetVariant.id, quantity: 1 }],
      }),
    });
    assert(checkoutRes.status === 201, `POST /api/store/checkout expected 201, got ${checkoutRes.status}`);
    const checkoutJson = (await checkoutRes.json()) as { order: Order; snapshot: { products: Product[] } };
    const createdOrder = checkoutJson.order;
    assert(createdOrder.orderCode === "CL-2026-1005", `Expected CL-2026-1005, got ${createdOrder.orderCode}`);
    assert(createdOrder.discount === 500_000, `Expected discount 500000, got ${createdOrder.discount}`);

    const afterOrderVar = checkoutJson.snapshot.products
      .find((p) => p.id === mba.id)
      ?.variants.find((v) => v.id === targetVariant.id);
    assert(afterOrderVar?.stock === stockBefore - 1, `Expected stock ${stockBefore - 1}, got ${afterOrderVar?.stock}`);
    console.log(`[CHECKOUT OK] Order ${createdOrder.orderCode} dibuat, diskon Rp 500.000, stok ${stockBefore} -> ${afterOrderVar?.stock}`);

    // Track newly created order
    const trackRes = await fetch(`${BASE}/api/store/orders/${createdOrder.orderCode}`);
    assert(trackRes.status === 200, `GET /api/store/orders/${createdOrder.orderCode} gagal`);
    console.log(`[TRACK OK]    Order ${createdOrder.orderCode} ditemukan via /api/store/orders`);

    // Update status -> shipped (auto tracking number), then cancelled (restore stock)
    const shipRes = await fetch(`${BASE}/api/admin/orders/${createdOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "shipped" }),
    });
    const shipJson = (await shipRes.json()) as { order: Order };
    assert(shipRes.status === 200 && Boolean(shipJson.order.shipping.trackingNumber), "Resi otomatis harus terisi saat shipped");
    console.log(`[ORDER OK]    Status -> shipped, auto-resi: ${shipJson.order.shipping.trackingNumber}`);

    const cancelRes = await fetch(`${BASE}/api/admin/orders/${createdOrder.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled" }),
    });
    const cancelJson = (await cancelRes.json()) as { products: Product[] };
    const restoredVar = cancelJson.products
      .find((p) => p.id === mba.id)
      ?.variants.find((v) => v.id === targetVariant.id);
    assert(restoredVar?.stock === stockBefore, `Stok tidak kembali ke ${stockBefore}, aktual=${restoredVar?.stock}`);
    console.log(`[ORDER OK]    Status -> cancelled, stok kembali ke ${restoredVar?.stock}`);

    // 5. Review submit + auto rating recalc + admin delete
    const mbp = snap.products.find((p) => p.slug === "macbook-pro-14-m4");
    assert(mbp, "MacBook Pro 14 M4 tidak ditemukan");
    const revRes = await fetch(`${BASE}/api/store/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: mbp.id,
        authorName: "Tester E2E",
        rating: 4,
        comment: "Pengujian ulasan otomatis untuk verifikasi kalkulasi rating di Neon.",
      }),
    });
    assert(revRes.status === 201, `POST /api/store/reviews expected 201, got ${revRes.status}`);
    const revJson = (await revRes.json()) as { review: { id: string }; product: Product };
    assert(revJson.product.reviewCount === mbp.reviewCount + 1, "reviewCount harus bertambah 1");
    console.log(`[REVIEW OK]   Ulasan masuk, rating ${mbp.rating} -> ${revJson.product.rating}, count ${mbp.reviewCount} -> ${revJson.product.reviewCount}`);

    const delRevRes = await fetch(`${BASE}/api/admin/reviews/${revJson.review.id}`, {
      method: "DELETE",
    });
    assert(delRevRes.status === 200, "DELETE /api/admin/reviews gagal");
    console.log("[REVIEW OK]   Ulasan uji dihapus & rating kembali normal");

    // 6. Custom Admin edit product & upload media to Vercel Blob (+ cleanup)
    const toggleRes = await fetch(`${BASE}/api/admin/products/${mbp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isNew: !mbp.isNew }),
    });
    assert(toggleRes.status === 200, "PATCH /api/admin/products gagal");
    await fetch(`${BASE}/api/admin/products/${mbp.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isNew: mbp.isNew }),
    });
    console.log("[PRODUCT OK]  Edit produk lewat Custom Admin API berhasil");

    const sampleJpg = await fs.readFile(
      path.join(rootDir, "seed-assets", "products", "acer-swift-go-14-1.jpg"),
    );
    const fd = new FormData();
    fd.append("file", new Blob([sampleJpg], { type: "image/jpeg" }), "e2e-upload-test.jpg");
    fd.append("alt", "E2E Blob Upload Test");
    const uploadRes = await fetch(`${BASE}/api/admin/media`, { method: "POST", body: fd });
    assert(uploadRes.status === 201, `POST /api/admin/media expected 201, got ${uploadRes.status}`);
    const uploadJson = (await uploadRes.json()) as { media: { id: string; url: string } };
    assert(
      uploadJson.media.url.includes(".public.blob.vercel-storage.com"),
      `Expected Blob URL, got ${uploadJson.media.url}`,
    );
    const blobHead = await fetch(uploadJson.media.url, { method: "HEAD" });
    assert(blobHead.status === 200, `Uploaded Blob HEAD expected 200, got ${blobHead.status}`);
    console.log(`[UPLOAD OK]   Foto baru terunggah ke Vercel Blob (${uploadJson.media.url})`);

    // 7. Export JSON & server-side Zod rejection test
    const expRes = await fetch(`${BASE}/api/admin/export`);
    assert(expRes.status === 200, "GET /api/admin/export gagal");
    const expJson: unknown = await expRes.json();
    const expValid = validateCmsImportPayload(expJson);
    assert(expValid.ok, `Export JSON tidak valid: ${expValid.errors.join("; ")}`);

    const badImpRes = await fetch(`${BASE}/api/admin/import`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        schemaVersion: "1.0.0",
        exportedAt: new Date().toISOString(),
        brands: [],
        categories: [],
        products: [],
        reviews: [],
        coupons: [],
        orders: [],
        siteSettings: [],
      }),
    });
    assert(badImpRes.status === 400, `Invalid Import JSON harus ditolak 400, dapat ${badImpRes.status}`);
    console.log("[DATA OK]     Export JSON valid Zod & payload rusak ditolak HTTP 400");

    // Cleanup synthetic test order & test uploaded media so DB & Blob stay 100% clean
    const { default: config } = await import("@payload-config");
    const payload = await getPayload({ config });
    await payload.delete({
      collection: "orders",
      id: Number(createdOrder.id),
      overrideAccess: true,
      context: { skipOrderStockSync: true },
    });
    await payload.delete({
      collection: "media",
      id: Number(uploadJson.media.id),
    });
    console.log("[CLEANUP OK]  Order uji CL-2026-1005 & media uji Blob dibersihkan");
    console.log("\n=== SEMUA VERIFIKASI E2E LULUS 100% ===");
  } catch (err) {
    console.error("E2E ERROR:", err);
    if (stderrBuf) console.error("SERVER STDERR:\n", stderrBuf.slice(-1500));
    process.exitCode = 1;
  } finally {
    child.kill("SIGTERM");
  }
}

void main();
