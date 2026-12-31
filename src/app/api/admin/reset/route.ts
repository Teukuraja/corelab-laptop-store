import { NextResponse } from "next/server";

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
    const payload = await getPayloadClient();

    // Pertahankan 24 dokumen Media Vercel Blob yang sudah terunggah
    const mediaRes = await payload.find({
      collection: "media",
      limit: 500,
      pagination: false,
      depth: 0,
    });
    const mediaByFilename = new Map<string, { id: number; url: string; alt: string }>();
    for (const m of mediaRes.docs) {
      if (m.filename) {
        mediaByFilename.set(m.filename, {
          id: m.id,
          url: m.url ?? "",
          alt: m.alt ?? "",
        });
      }
    }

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
    await payload.delete({ collection: "coupons", where: { id: { exists: true } } });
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

    const brandMap = new Map<string, number>();
    for (const b of seedBrands) {
      const created = await payload.create({
        collection: "brands",
        data: { name: b.name, slug: b.slug, description: b.description ?? "" },
      });
      brandMap.set(b.id, created.id);
    }

    const categoryMap = new Map<string, number>();
    for (const c of seedCategories) {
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

    const productMap = new Map<
      string,
      { id: number; slug: string; firstImageUrl: string; variants: Array<{ id: string; sku: string }> }
    >();
    for (const p of seedProducts) {
      const brandId = brandMap.get(p.brandId);
      const categoryId = categoryMap.get(p.categoryId);
      if (brandId === undefined || categoryId === undefined) continue;

      const files = PRODUCT_IMAGE_FILES[p.slug] ?? [];
      const imageRows = files
        .map((fn, idx) => {
          const m = mediaByFilename.get(fn);
          return m ? { media: m.id, alt: p.images[idx]?.alt ?? m.alt } : null;
        })
        .filter((x): x is { media: number; alt: string } => x !== null);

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
          rating: p.rating,
          reviewCount: p.reviewCount,
          faqs: p.faqs.map((f) => ({ question: f.question, answer: f.answer })),
          meta: {
            title: p.meta.title ?? "",
            description: p.meta.description ?? "",
          },
        },
      });
      const firstMedia = files[0] ? mediaByFilename.get(files[0]) : undefined;
      productMap.set(p.id, {
        id: created.id,
        slug: created.slug,
        firstImageUrl: firstMedia?.url ?? "",
        variants: (created.variants ?? []).map((v) => ({ id: String(v.id ?? ""), sku: v.sku })),
      });
    }

    for (const r of seedReviews) {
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

    for (const c of seedCoupons) {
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

    for (const o of seedOrders) {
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
              imageUrl: prod?.firstImageUrl || "",
            };
          }),
          ...(o.couponCode ? { couponCode: o.couponCode } : {}),
          subtotal: o.subtotal,
          discount: o.discount,
          total: o.total,
        },
      });
    }

    const heroProd = productMap.get(seedSiteSettings.heroProductId);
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
        heroProduct: heroProd?.id ?? null,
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

    revalidateStoreAndAdmin();
    const snapshot = await fetchAdminSnapshot(payload);
    return NextResponse.json({ ok: true, snapshot });
  } catch (err) {
    return apiError(err, "Gagal mereset data ke kondisi awal.");
  }
}
