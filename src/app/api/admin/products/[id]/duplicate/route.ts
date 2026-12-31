import { NextResponse } from "next/server";

import { mapProduct } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const numId = toNumericId(id);
    if (numId === null) return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    const source = await payload.findByID({ collection: "products", id: numId, depth: 0 });
    if (!source) return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });

    const allProducts = await payload.find({
      collection: "products",
      limit: 500,
      pagination: false,
      depth: 0,
    });
    const usedSlugs = new Set(allProducts.docs.map((p) => p.slug));
    const usedSkus = new Set(
      allProducts.docs.flatMap((p) => (p.variants ?? []).map((v) => v.sku.toUpperCase())),
    );

    let slug = `${source.slug}-salinan`;
    let n = 2;
    while (usedSlugs.has(slug)) slug = `${source.slug}-salinan-${n++}`;

    const nextSku = (base: string) => {
      let candidate = `${base}-COPY`;
      let i = 2;
      while (usedSkus.has(candidate.toUpperCase())) candidate = `${base}-COPY${i++}`;
      usedSkus.add(candidate.toUpperCase());
      return candidate;
    };

    const brandId = typeof source.brand === "object" ? source.brand.id : source.brand;
    const categoryId = typeof source.category === "object" ? source.category.id : source.category;

    const created = await payload.create({
      collection: "products",
      depth: 2,
      data: {
        name: `${source.name} (Salinan)`,
        slug,
        brand: brandId,
        category: categoryId,
        tagline: source.tagline ?? "",
        description: source.description ?? "",
        status: "draft",
        isFeatured: false,
        isNew: false,
        images: (source.images ?? []).map((img) => ({
          ...(img.media ? { media: typeof img.media === "object" ? img.media.id : img.media } : {}),
          ...(img.externalUrl ? { externalUrl: img.externalUrl } : {}),
          ...(img.alt ? { alt: img.alt } : {}),
        })),
        specs: {
          cpu: source.specs.cpu,
          cpuSeries: source.specs.cpuSeries,
          gpu: source.specs.gpu,
          gpuSeries: source.specs.gpuSeries,
          displaySizeInch: source.specs.displaySizeInch,
          displayRes: source.specs.displayRes,
          refreshRateHz: source.specs.refreshRateHz,
          weightKg: source.specs.weightKg,
          batteryWh: source.specs.batteryWh,
          os: source.specs.os,
          ports: (source.specs.ports ?? []).map((p) => ({ label: p.label })),
        },
        variants: (source.variants ?? []).map((v) => ({
          sku: nextSku(v.sku),
          label: v.label ?? "",
          ramGB: v.ramGB,
          storageGB: v.storageGB,
          price: v.price,
          ...(v.originalPrice !== null && v.originalPrice !== undefined
            ? { originalPrice: v.originalPrice }
            : {}),
          stock: v.stock,
        })),
        basePrice: source.basePrice,
        ...(source.originalPrice !== null && source.originalPrice !== undefined
          ? { originalPrice: source.originalPrice }
          : {}),
        rating: 0,
        reviewCount: 0,
        faqs: (source.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
        meta: {
          title: source.meta?.title ?? "",
          description: source.meta?.description ?? "",
        },
      },
    });

    revalidateStoreAndAdmin();
    return NextResponse.json(
      { product: mapProduct(created as unknown as Record<string, unknown>) },
      { status: 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal menduplikasi produk.");
  }
}
