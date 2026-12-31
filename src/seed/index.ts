import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import dotenv from "dotenv";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dirname, "../..");

// Muat .env.local lebih dulu sebelum config Payload diimpor
dotenv.config({ path: path.join(rootDir, ".env.local") });
dotenv.config({ path: path.join(rootDir, ".env") });

import { del, list } from "@vercel/blob";
import { getPayload } from "payload";

import {
  PRODUCT_IMAGE_FILES,
  seedBrands,
  seedCategories,
  seedCoupons,
  seedOrders,
  seedProducts,
  seedReviews,
  seedSiteSettings,
} from "@/data/seed-data";

const ASSETS_DIR = path.join(rootDir, "seed-assets", "products");

async function fileExists(filePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(filePath);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

async function seed() {
  if (!process.env.DATABASE_URI) {
    console.error("ERROR: DATABASE_URI belum diisi di .env.local.");
    process.exit(1);
  }
  if (!process.env.PAYLOAD_SECRET) {
    console.error("ERROR: PAYLOAD_SECRET belum diisi di .env.local.");
    process.exit(1);
  }

  const reset = process.argv.includes("--reset");
  const replaceMedia = process.argv.includes("--replace-media");
  const { default: config } = await import("@payload-config");
  const payload = await getPayload({ config });

  console.log("=== FLAPTOP Payload Seed ===");
  console.log(`Vercel Blob aktif : ${Boolean(process.env.BLOB_READ_WRITE_TOKEN)}`);
  console.log(`Mode reset        : ${reset}`);
  console.log(`Replace media     : ${replaceMedia}\n`);

  // 1. Admin user awal untuk login /panel-flaptop/login & /cms
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@flaptop.store";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD?.trim();
  const existingUsers = await payload.find({ collection: "users", limit: 1 });
  if (existingUsers.totalDocs === 0) {
    if (!adminPassword) {
      console.error("ERROR: SEED_ADMIN_PASSWORD belum diisi di .env.local untuk membuat admin awal.");
      process.exit(1);
    }
    await payload.create({
      collection: "users",
      data: {
        email: adminEmail,
        password: adminPassword,
        name: "Admin FLAPTOP",
        role: "admin",
      },
    });
    console.log(`[USER] Admin awal dibuat: ${adminEmail}`);
  } else {
    console.log(`[USER] Sudah ada user admin (${existingUsers.totalDocs}), dilewati.`);
  }

  // Opsional: bersihkan koleksi konten jika --reset
  if (reset) {
    console.log("\n[RESET] Menghapus data lama (orders, reviews, products, coupons, categories, brands)...");
    await payload.delete({ collection: "orders", where: { id: { exists: true } }, context: { skipOrderStockSync: true } });
    await payload.delete({ collection: "reviews", where: { id: { exists: true } }, context: { skipRatingSync: true } });
    await payload.delete({ collection: "products", where: { id: { exists: true } }, context: { skipCascadeDelete: true } });
    await payload.delete({ collection: "coupons", where: { id: { exists: true } } });
    await payload.delete({ collection: "categories", where: { id: { exists: true } }, context: { skipIntegrityCheck: true } });
    await payload.delete({ collection: "brands", where: { id: { exists: true } }, context: { skipIntegrityCheck: true } });
  }

  // 2. Brands (idempoten by slug)
  const brandIdBySeedId = new Map<string, number>();
  for (const b of seedBrands) {
    const found = await payload.find({
      collection: "brands",
      where: { slug: { equals: b.slug } },
      limit: 1,
      depth: 0,
    });
    if (found.docs[0]) {
      brandIdBySeedId.set(b.id, found.docs[0].id);
    } else {
      const created = await payload.create({
        collection: "brands",
        data: {
          name: b.name,
          slug: b.slug,
          description: b.description ?? "",
        },
      });
      brandIdBySeedId.set(b.id, created.id);
    }
  }
  console.log(`[BRANDS] Siap: ${brandIdBySeedId.size}/${seedBrands.length}`);

  // 3. Categories (idempoten by slug)
  const categoryIdBySeedId = new Map<string, number>();
  for (const c of seedCategories) {
    const found = await payload.find({
      collection: "categories",
      where: { slug: { equals: c.slug } },
      limit: 1,
      depth: 0,
    });
    if (found.docs[0]) {
      categoryIdBySeedId.set(c.id, found.docs[0].id);
    } else {
      const created = await payload.create({
        collection: "categories",
        data: {
          name: c.name,
          slug: c.slug,
          description: c.description ?? "",
          order: c.order,
        },
      });
      categoryIdBySeedId.set(c.id, created.id);
    }
  }
  console.log(`[CATEGORIES] Siap: ${categoryIdBySeedId.size}/${seedCategories.length}`);

  // Opsional: bersihkan media lama di Neon & Vercel Blob agar tidak dobel sebelum upload foto asli
  if (replaceMedia || reset) {
    console.log("\n[MEDIA CLEANUP] Melepas relasi gambar pada produk dan menghapus media lama...");
    const existingProducts = await payload.find({
      collection: "products",
      limit: 500,
      pagination: false,
      depth: 0,
    });
    for (const prod of existingProducts.docs) {
      await payload.update({
        collection: "products",
        id: prod.id,
        data: { images: [] },
        context: { skipProductSync: true },
      });
    }
    await payload.delete({
      collection: "media",
      where: { id: { exists: true } },
    });
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const leftover = await list({ token: process.env.BLOB_READ_WRITE_TOKEN });
      if (leftover.blobs.length > 0) {
        await del(
          leftover.blobs.map((b) => b.url),
          { token: process.env.BLOB_READ_WRITE_TOKEN },
        );
        console.log(`[MEDIA CLEANUP] Menghapus ${leftover.blobs.length} sisa objek di Vercel Blob.`);
      } else {
        console.log("[MEDIA CLEANUP] Vercel Blob sudah bersih (0 objek tersisa).");
      }
    }
  }

  // 4. Media — baca 24 file .jpg dari seed-assets/products/ & unggah ke Payload Media (Vercel Blob)
  const mediaByFilename = new Map<string, { id: number; url: string; alt: string }>();
  const missingImages: string[] = [];

  for (const product of seedProducts) {
    const files = PRODUCT_IMAGE_FILES[product.slug] ?? [];
    for (let i = 0; i < files.length; i++) {
      const filename = files[i]!;
      const alt = product.images[i]?.alt ?? `${product.name} foto ${i + 1}`;

      const existing = await payload.find({
        collection: "media",
        where: { filename: { equals: filename } },
        limit: 1,
        depth: 0,
      });
      if (existing.docs[0]) {
        const doc = existing.docs[0];
        mediaByFilename.set(filename, { id: doc.id, url: doc.url ?? "", alt: doc.alt ?? alt });
        continue;
      }

      const localPath = path.join(ASSETS_DIR, filename);
      if (!(await fileExists(localPath))) {
        missingImages.push(filename);
        continue;
      }

      const uploaded = await payload.create({
        collection: "media",
        data: { alt },
        filePath: localPath,
      });
      mediaByFilename.set(filename, {
        id: uploaded.id,
        url: uploaded.url ?? "",
        alt: uploaded.alt ?? alt,
      });
    }
  }
  console.log(`[MEDIA] Terunggah/tersedia: ${mediaByFilename.size}/24`);
  if (missingImages.length > 0) {
    console.warn(
      `[MEDIA WARNING] ${missingImages.length} file foto belum ditemukan di seed-assets/products/.\n` +
        `  Jalankan \`npm run generate-assets\` atau salin manual file .jpg, lalu jalankan \`npm run seed\` ulang (aman/idempoten).`,
    );
  }

  // 5. Products (idempoten by slug; juga otomatis melengkapi gambar jika media baru tersedia)
  const productInfoBySeedId = new Map<
    string,
    { id: number; slug: string; firstImageUrl: string; variants: Array<{ id: string; sku: string }> }
  >();

  for (const p of seedProducts) {
    const brandId = brandIdBySeedId.get(p.brandId);
    const categoryId = categoryIdBySeedId.get(p.categoryId);
    if (brandId === undefined || categoryId === undefined) continue;

    const files = PRODUCT_IMAGE_FILES[p.slug] ?? [];
    const imageRows = files
      .map((filename, idx) => {
        const m = mediaByFilename.get(filename);
        if (!m) return null;
        return {
          media: m.id,
          alt: p.images[idx]?.alt ?? m.alt,
        };
      })
      .filter((row): row is { media: number; alt: string } => row !== null);

    const found = await payload.find({
      collection: "products",
      where: { slug: { equals: p.slug } },
      limit: 1,
      depth: 1,
    });

    if (found.docs[0]) {
      let existing = found.docs[0];
      // Jika sebelumnya di-seed tanpa foto dan kini foto sudah tersedia, pasang fotonya
      if ((!existing.images || existing.images.length === 0) && imageRows.length > 0) {
        existing = await payload.update({
          collection: "products",
          id: existing.id,
          data: { images: imageRows },
          context: { skipProductSync: true },
        });
      }
      const firstFile = files[0] ? mediaByFilename.get(files[0]) : undefined;
      productInfoBySeedId.set(p.id, {
        id: existing.id,
        slug: existing.slug,
        firstImageUrl: firstFile?.url ?? "",
        variants: (existing.variants ?? []).map((v) => ({ id: String(v.id ?? ""), sku: v.sku })),
      });
      continue;
    }

    const created = await payload.create({
      collection: "products",
      data: {
        name: p.name,
        slug: p.slug,
        brand: brandId,
        category: categoryId,
        tagline: p.tagline,
        description: p.description,
        status: p.status,
        isFeatured: p.isFeatured,
        isNew: p.isNew,
        images: imageRows,
        specs: {
          cpu: p.specs.cpu,
          cpuSeries: p.specs.cpuSeries,
          gpu: p.specs.gpu,
          gpuSeries: p.specs.gpuSeries,
          displaySizeInch: p.specs.displaySizeInch,
          displayRes: p.specs.displayRes,
          refreshRateHz: p.specs.refreshRateHz,
          weightKg: p.specs.weightKg,
          batteryWh: p.specs.batteryWh,
          os: p.specs.os,
          ports: p.specs.ports.map((label) => ({ label })),
        },
        variants: p.variants.map((v) => ({
          sku: v.sku,
          label: v.label,
          ramGB: v.ramGB,
          storageGB: v.storageGB,
          price: v.price,
          ...(v.originalPrice !== undefined ? { originalPrice: v.originalPrice } : {}),
          stock: v.stock,
        })),
        basePrice: p.basePrice,
        ...(p.originalPrice !== undefined ? { originalPrice: p.originalPrice } : {}),
        rating: p.rating,
        reviewCount: p.reviewCount,
        faqs: p.faqs.map((f) => ({ question: f.question, answer: f.answer })),
        meta: {
          title: p.meta.title ?? "",
          description: p.meta.description ?? "",
        },
      },
    });

    const firstFile = files[0] ? mediaByFilename.get(files[0]) : undefined;
    productInfoBySeedId.set(p.id, {
      id: created.id,
      slug: created.slug,
      firstImageUrl: firstFile?.url ?? "",
      variants: (created.variants ?? []).map((v) => ({ id: String(v.id ?? ""), sku: v.sku })),
    });
  }
  console.log(`[PRODUCTS] Siap: ${productInfoBySeedId.size}/${seedProducts.length}`);

  // 6. Reviews (idempoten by product + authorName + comment)
  let seededReviewCount = 0;
  for (const r of seedReviews) {
    const prod = productInfoBySeedId.get(r.productId);
    if (!prod) continue;
    const existing = await payload.find({
      collection: "reviews",
      where: {
        and: [
          { product: { equals: prod.id } },
          { authorName: { equals: r.authorName } },
        ],
      },
      limit: 5,
      depth: 0,
    });
    const dup = (existing.docs as Array<{ comment?: string }>).some((d) => d.comment === r.comment);
    if (dup) {
      seededReviewCount++;
      continue;
    }
    await payload.create({
      collection: "reviews",
      data: {
        product: prod.id,
        authorName: r.authorName,
        rating: r.rating,
        comment: r.comment,
        verified: r.verified,
      },
    });
    seededReviewCount++;
  }
  console.log(`[REVIEWS] Siap: ${seededReviewCount}/${seedReviews.length}`);

  // 7. Coupons (idempoten by code)
  let seededCouponCount = 0;
  for (const c of seedCoupons) {
    const found = await payload.find({
      collection: "coupons",
      where: { code: { equals: c.code } },
      limit: 1,
      depth: 0,
    });
    if (!found.docs[0]) {
      await payload.create({
        collection: "coupons",
        data: {
          code: c.code,
          type: c.type,
          value: c.value,
          minSpend: c.minSpend,
          ...(c.maxDiscount !== undefined ? { maxDiscount: c.maxDiscount } : {}),
          isActive: c.isActive,
          description: c.description ?? "",
        },
      });
    }
    seededCouponCount++;
  }
  console.log(`[COUPONS] Siap: ${seededCouponCount}/${seedCoupons.length}`);

  // 8. Orders (idempoten by orderCode; skipOrderStockSync agar stok seed tetap presisi)
  let seededOrderCount = 0;
  for (const o of seedOrders) {
    const found = await payload.find({
      collection: "orders",
      where: { orderCode: { equals: o.orderCode } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    });
    if (found.docs[0]) {
      const existingOrder = found.docs[0];
      const needsImageSync = (existingOrder.items ?? []).some((item) => {
        const matched = [...productInfoBySeedId.values()].find((p) => p.slug === item.productSlug);
        return (
          !item.imageUrl ||
          item.imageUrl.startsWith("/api/media/file/") ||
          (matched?.firstImageUrl && item.imageUrl !== matched.firstImageUrl)
        );
      });
      if (needsImageSync) {
        await payload.update({
          collection: "orders",
          id: existingOrder.id,
          overrideAccess: true,
          context: { skipOrderStockSync: true },
          data: {
            items: (existingOrder.items ?? []).map((item) => {
              const matched = [...productInfoBySeedId.values()].find(
                (p) => p.slug === item.productSlug,
              );
              return {
                ...item,
                imageUrl: matched?.firstImageUrl || item.imageUrl || "",
              };
            }),
          },
        });
      }
      seededOrderCount++;
      continue;
    }

    await payload.create({
        collection: "orders",
        overrideAccess: true,
        context: { skipOrderStockSync: true },
        data: {
          orderCode: o.orderCode,
          status: o.status,
          customer: {
            name: o.customer.name,
            phone: o.customer.phone,
            email: o.customer.email,
            address: o.customer.address,
            city: o.customer.city,
            notes: o.customer.notes ?? "",
          },
          shipping: {
            courier: o.shipping.courier,
            service: o.shipping.service,
            cost: o.shipping.cost,
            ...(o.shipping.trackingNumber ? { trackingNumber: o.shipping.trackingNumber } : {}),
          },
          paymentMethod: o.paymentMethod,
          items: o.items.map((item) => {
            const prod = productInfoBySeedId.get(item.productId);
            const matchedVariant = prod?.variants.find((v) => v.sku === item.sku);
            return {
              ...(prod ? { product: prod.id } : {}),
              productIdSnapshot: prod ? String(prod.id) : item.productId,
              productSlug: item.productSlug,
              productName: item.productName,
              variantId: matchedVariant?.id || item.variantId,
              variantLabel: item.variantLabel,
              sku: item.sku,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              imageUrl: prod?.firstImageUrl || "",
            };
          }),
          ...(o.couponCode ? { couponCode: o.couponCode } : {}),
          subtotal: o.subtotal,
          discount: o.discount,
          total: o.total,
        },
      });
    seededOrderCount++;
  }
  console.log(`[ORDERS] Siap: ${seededOrderCount}/${seedOrders.length}`);

  // 9. Global SiteSettings
  const heroProd = productInfoBySeedId.get(seedSiteSettings.heroProductId);
  const currentSettings = (await payload.findGlobal({
    slug: "site-settings",
    depth: 0,
  })) as unknown as { heroProduct?: unknown; trustItems?: unknown[] };

  if (reset || !currentSettings.trustItems || currentSettings.trustItems.length === 0) {
    await payload.updateGlobal({
      slug: "site-settings",
      data: {
        brandName: seedSiteSettings.brandName,
        siteTitle: seedSiteSettings.siteTitle,
        tagline: seedSiteSettings.tagline,
        metaDescription: seedSiteSettings.metaDescription,
        whatsappNumber: seedSiteSettings.whatsappNumber,
        whatsappMessage: seedSiteSettings.whatsappMessage,
        businessEmail: seedSiteSettings.businessEmail,
        storeAddress: seedSiteSettings.storeAddress,
        operatingHours: seedSiteSettings.operatingHours,
        socialInstagram: seedSiteSettings.socialInstagram,
        socialTiktok: seedSiteSettings.socialTiktok,
        socialTokopedia: seedSiteSettings.socialTokopedia,
        socialShopee: seedSiteSettings.socialShopee,
        announcementText: seedSiteSettings.announcementText,
        announcementActive: seedSiteSettings.announcementActive,
        promoStrip: seedSiteSettings.promoStrip,
        heroBadge: seedSiteSettings.heroBadge,
        heroHeadline: seedSiteSettings.heroHeadline,
        heroSubheadline: seedSiteSettings.heroSubheadline,
        heroCtaLabel: seedSiteSettings.heroCtaLabel,
        ...(heroProd ? { heroProduct: heroProd.id } : {}),
        trustItems: seedSiteSettings.trustItems.map((t) => ({
          title: t.title,
          description: t.description,
        })),
        footerDescription: seedSiteSettings.footerDescription,
        footerCopyright: seedSiteSettings.footerCopyright,
        storeFaqs: seedSiteSettings.storeFaqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        })),
      },
    });
    console.log("[SITE SETTINGS] Pengaturan situs diisi.");
  } else {
    console.log("[SITE SETTINGS] Sudah terisi, dilewati (pakai --reset untuk menimpa).");
  }

  console.log("\nSeeding selesai!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Gagal menjalankan seed:", err);
  process.exit(1);
});
