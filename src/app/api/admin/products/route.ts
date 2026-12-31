import { NextResponse } from "next/server";
import { z } from "zod";

import { mapProduct } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";
import { slugify, variantLabel } from "@/lib/format";
import { CPU_SERIES, GPU_SERIES } from "@/lib/store-config";

const saveProductSchema = z.object({
  id: z.string().optional(),
  slug: z.string().optional(),
  name: z.string().trim().min(3, "Nama produk minimal 3 karakter."),
  brandId: z.string().trim().min(1, "Pilih merek."),
  categoryId: z.string().trim().min(1, "Pilih kategori."),
  tagline: z.string().default(""),
  description: z.string().default(""),
  status: z.enum(["published", "draft"]),
  isFeatured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  images: z
    .array(
      z.object({
        id: z.string().optional(),
        mediaId: z.string().optional(),
        url: z.string().trim(),
        alt: z.string().default(""),
      }),
    )
    .default([]),
  specs: z.object({
    cpu: z.string().trim().min(1, "Isi nama prosesor."),
    cpuSeries: z.enum(CPU_SERIES),
    gpu: z.string().trim().min(1, "Isi nama kartu grafis."),
    gpuSeries: z.enum(GPU_SERIES),
    displaySizeInch: z.number().finite().positive(),
    displayRes: z.string().trim().min(1),
    refreshRateHz: z.number().finite().int().positive(),
    weightKg: z.number().finite().positive(),
    batteryWh: z.number().finite().positive(),
    os: z.string().trim().min(1),
    ports: z.array(z.string()).default([]),
  }),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        sku: z.string().trim().min(1, "SKU wajib diisi."),
        label: z.string().optional(),
        ramGB: z.number().finite().int().positive(),
        storageGB: z.number().finite().int().positive(),
        price: z.number().finite().positive(),
        originalPrice: z.number().finite().positive().optional(),
        stock: z.number().finite().int().min(0),
      }),
    )
    .min(1, "Tambahkan minimal satu varian."),
  originalPrice: z.number().finite().positive().optional(),
  faqs: z
    .array(
      z.object({
        id: z.string().optional(),
        question: z.string().trim().min(1),
        answer: z.string().trim().min(1),
      }),
    )
    .default([]),
  meta: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
    })
    .default({}),
});

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;

  try {
    const body: unknown = await request.json();
    const parsed = saveProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data produk tidak valid." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const brandNumId = toNumericId(input.brandId);
    const categoryNumId = toNumericId(input.categoryId);
    if (brandNumId === null || categoryNumId === null) {
      return NextResponse.json({ error: "Merek atau kategori tidak valid." }, { status: 400 });
    }

    const payload = await getCoreLabPayload();
    const existingId = input.id ? toNumericId(input.id) : null;

    // Cek keunikan SKU di seluruh katalog
    const skus = input.variants.map((v) => v.sku.trim().toUpperCase());
    if (new Set(skus).size !== skus.length) {
      return NextResponse.json({ error: "SKU tidak boleh duplikat dalam satu produk." }, { status: 400 });
    }

    const allProducts = await payload.find({
      collection: "products",
      limit: 500,
      pagination: false,
      depth: 0,
    });
    const otherProducts = allProducts.docs.filter((p) => p.id !== existingId);
    const otherSkus = new Set(
      otherProducts.flatMap((p) => (p.variants ?? []).map((v) => v.sku.toUpperCase())),
    );
    if (skus.some((sku) => otherSkus.has(sku))) {
      return NextResponse.json({ error: "SKU harus unik di seluruh katalog." }, { status: 400 });
    }

    // Pastikan slug unik
    const baseSlug = slugify(input.slug || input.name) || `produk-${Date.now()}`;
    let slug = baseSlug;
    let suffix = 2;
    const otherSlugs = new Set(otherProducts.map((p) => p.slug));
    while (otherSlugs.has(slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    // Cocokkan URL gambar ke koleksi Media (Vercel Blob) agar relasi upload terjaga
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

    const imageRows = input.images
      .filter((img) => img.url.length > 0)
      .map((img) => {
        const linkedMediaId =
          (img.mediaId ? toNumericId(img.mediaId) : null) ?? mediaIdByUrl.get(img.url) ?? null;
        return {
          ...(linkedMediaId !== null ? { media: linkedMediaId } : { externalUrl: img.url }),
          alt: img.alt.trim() || input.name,
        };
      });

    const variantRows = input.variants.map((v) => ({
      sku: v.sku.trim().toUpperCase(),
      label: variantLabel(v.ramGB, v.storageGB),
      ramGB: v.ramGB,
      storageGB: v.storageGB,
      price: Math.round(v.price),
      ...(v.originalPrice !== undefined ? { originalPrice: Math.round(v.originalPrice) } : {}),
      stock: Math.max(0, Math.floor(v.stock)),
    }));

    const data = {
      name: input.name,
      slug,
      brand: brandNumId,
      category: categoryNumId,
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      status: input.status,
      isFeatured: input.isFeatured,
      isNew: input.isNew,
      images: imageRows,
      specs: {
        cpu: input.specs.cpu,
        cpuSeries: input.specs.cpuSeries,
        gpu: input.specs.gpu,
        gpuSeries: input.specs.gpuSeries,
        displaySizeInch: input.specs.displaySizeInch,
        displayRes: input.specs.displayRes,
        refreshRateHz: input.specs.refreshRateHz,
        weightKg: input.specs.weightKg,
        batteryWh: input.specs.batteryWh,
        os: input.specs.os,
        ports: input.specs.ports.map((label) => ({ label })),
      },
      variants: variantRows,
      basePrice: Math.min(...variantRows.map((v) => v.price)),
      ...(input.originalPrice !== undefined ? { originalPrice: Math.round(input.originalPrice) } : {}),
      faqs: input.faqs.map((f) => ({ question: f.question, answer: f.answer })),
      meta: {
        title: input.meta.title?.trim() ?? "",
        description: input.meta.description?.trim() ?? "",
      },
    };

    const isUpdate =
      existingId !== null && allProducts.docs.some((p) => p.id === existingId);

    const saved = isUpdate
      ? await payload.update({
          collection: "products",
          id: existingId,
          data,
          depth: 2,
        })
      : await payload.create({
          collection: "products",
          data: { ...data, rating: 0, reviewCount: 0 },
          depth: 2,
        });

    revalidateStoreAndAdmin(slug);
    return NextResponse.json(
      { product: mapProduct(saved as unknown as Record<string, unknown>) },
      { status: isUpdate ? 200 : 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal menyimpan produk.");
  }
}
