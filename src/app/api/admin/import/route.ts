import { NextResponse } from "next/server";

import { MAX_IMPORT_BYTES, validateCmsImportPayload } from "@/lib/cms-schema";
import {
  apiError,
  assertAdminApiAuth,
  fetchAdminSnapshot,
  getPayloadClient,
  revalidateStoreAndAdmin,
} from "@/lib/cms-server";

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;

  try {
    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: "Ukuran berkas melebihi batas maksimal 5 MB." },
        { status: 413 },
      );
    }

    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: "Ukuran berkas melebihi batas maksimal 5 MB." },
        { status: 413 },
      );
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: "Berkas bukan JSON yang valid." }, { status: 400 });
    }

    const validation = validateCmsImportPayload(rawJson);
    if (!validation.ok || !validation.data) {
      return NextResponse.json(
        {
          error: "Validasi skema JSON gagal.",
          errors: validation.errors,
        },
        { status: 400 },
      );
    }

    const data = validation.data;
    const payload = await getPayloadClient();

    // Simpan peta media URL -> media ID sebelum mengganti koleksi konten agar foto Vercel Blob tetap tertaut
    const mediaRes = await payload.find({
      collection: "media",
      limit: 500,
      pagination: false,
      depth: 0,
    });
    const mediaIdByUrl = new Map<string, number>();
    for (const m of mediaRes.docs) {
      if (m.url) mediaIdByUrl.set(m.url, m.id);
    }

    // Hapus data lama secara berurutan (anak -> induk) tanpa mengubah media Blob atau users
    await payload.delete({
      collection: "orders",
      where: { id: { exists: true } },
      overrideAccess: true,
      context: { skipOrderStockSync: true },
    });
    await payload.delete({
      collection: "reviews",
      where: { id: { exists: true } },
      context: { skipRatingSync: true },
    });
    await payload.delete({
      collection: "products",
      where: { id: { exists: true } },
      context: { skipCascadeDelete: true },
    });
    await payload.delete({
      collection: "coupons",
      where: { id: { exists: true } },
    });
    await payload.delete({
      collection: "categories",
      where: { id: { exists: true } },
      context: { skipIntegrityCheck: true },
    });
    await payload.delete({
      collection: "brands",
      where: { id: { exists: true } },
      context: { skipIntegrityCheck: true },
    });

    // 1. Brands
    const brandMap = new Map<string, number>();
    for (const b of data.brands) {
      const created = await payload.create({
        collection: "brands",
        data: { name: b.name, slug: b.slug, description: b.description ?? "" },
      });
      brandMap.set(b.id, created.id);
    }

    // 2. Categories
    const categoryMap = new Map<string, number>();
    for (const c of data.categories) {
      const created = await payload.create({
        collection: "categories",
        data: {
          name: c.name,
          slug: c.slug,
          description: c.description ?? "",
          order: c.order,
        },
      });
      categoryMap.set(c.id, created.id);
    }

    // 3. Products
    const productMap = new Map<
      string,
      { id: number; slug: string; variants: Array<{ id: string; sku: string }> }
    >();
    for (const p of data.products) {
      const brandId = brandMap.get(p.brandId);
      const categoryId = categoryMap.get(p.categoryId);
      if (brandId === undefined || categoryId === undefined) continue;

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
          images: p.images.map((img) => {
            const mediaId = mediaIdByUrl.get(img.url);
            return {
              ...(mediaId !== undefined ? { media: mediaId } : { externalUrl: img.url }),
              alt: img.alt,
            };
          }),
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
      productMap.set(p.id, {
        id: created.id,
        slug: created.slug,
        variants: (created.variants ?? []).map((v) => ({ id: String(v.id ?? ""), sku: v.sku })),
      });
    }

    // 4. Reviews (otomatis hitung ulang rating produk melalui hook)
    for (const r of data.reviews) {
      const prod = productMap.get(r.productId);
      if (!prod) continue;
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
    }

    // 5. Coupons
    for (const c of data.coupons) {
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

    // 6. Orders (skipOrderStockSync agar stok produk hasil import tidak terpotong dua kali)
    for (const o of data.orders) {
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
            const prod = productMap.get(item.productId);
            const matchedVar = prod?.variants.find((v) => v.sku === item.sku);
            return {
              ...(prod ? { product: prod.id } : {}),
              productIdSnapshot: prod ? String(prod.id) : item.productId,
              productSlug: item.productSlug,
              productName: item.productName,
              variantId: matchedVar?.id || item.variantId,
              variantLabel: item.variantLabel,
              sku: item.sku,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              imageUrl: item.imageUrl,
            };
          }),
          ...(o.couponCode ? { couponCode: o.couponCode } : {}),
          subtotal: o.subtotal,
          discount: o.discount,
          total: o.total,
        },
      });
    }

    // 7. SiteSettings
    const heroProd = productMap.get(data.siteSettings.heroProductId);
    await payload.updateGlobal({
      slug: "site-settings",
      data: {
        brandName: data.siteSettings.brandName,
        siteTitle: data.siteSettings.siteTitle,
        tagline: data.siteSettings.tagline,
        metaDescription: data.siteSettings.metaDescription,
        whatsappNumber: data.siteSettings.whatsappNumber,
        whatsappMessage: data.siteSettings.whatsappMessage,
        businessEmail: data.siteSettings.businessEmail || undefined,
        storeAddress: data.siteSettings.storeAddress,
        operatingHours: data.siteSettings.operatingHours,
        socialInstagram: data.siteSettings.socialInstagram,
        socialTiktok: data.siteSettings.socialTiktok,
        socialTokopedia: data.siteSettings.socialTokopedia,
        socialShopee: data.siteSettings.socialShopee,
        announcementText: data.siteSettings.announcementText,
        announcementActive: data.siteSettings.announcementActive,
        promoStrip: data.siteSettings.promoStrip,
        heroBadge: data.siteSettings.heroBadge,
        heroHeadline: data.siteSettings.heroHeadline,
        heroSubheadline: data.siteSettings.heroSubheadline,
        heroCtaLabel: data.siteSettings.heroCtaLabel,
        heroProduct: heroProd?.id ?? null,
        trustItems: data.siteSettings.trustItems.map((t) => ({
          title: t.title,
          description: t.description,
        })),
        footerDescription: data.siteSettings.footerDescription,
        footerCopyright: data.siteSettings.footerCopyright,
        storeFaqs: data.siteSettings.storeFaqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        })),
      },
    });

    revalidateStoreAndAdmin();
    const snapshot = await fetchAdminSnapshot(payload);
    return NextResponse.json({
      ok: true,
      warnings: validation.warnings,
      snapshot,
    });
  } catch (err) {
    return apiError(err, "Gagal mengimpor berkas JSON.");
  }
}
