import { NextResponse } from "next/server";
import { z } from "zod";

import { mapSiteSettings } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getPayloadClient,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (u) => u === "" || u.startsWith("https://") || u.startsWith("http://"),
    "Tautan harus diawali https:// atau http://.",
  )
  .default("");

const settingsSchema = z.object({
  brandName: z.string().trim().min(1, "Nama brand wajib diisi.").default("FLAPTOP"),
  siteTitle: z.string().trim().min(1, "Judul tab browser wajib diisi."),
  tagline: z.string().default(""),
  metaDescription: z.string().default(""),
  whatsappNumber: z.string().trim().default(""),
  whatsappMessage: z.string().default(""),
  businessEmail: z
    .string()
    .trim()
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Format email bisnis tidak valid.")
    .default(""),
  storeAddress: z.string().default(""),
  operatingHours: z.string().default(""),
  socialInstagram: optionalUrlSchema,
  socialTiktok: optionalUrlSchema,
  socialTokopedia: optionalUrlSchema,
  socialShopee: optionalUrlSchema,
  announcementText: z.string().default(""),
  announcementActive: z.boolean(),
  promoStrip: z.string().default(""),
  heroBadge: z.string().default(""),
  heroHeadline: z.string().trim().min(1, "Headline hero wajib diisi."),
  heroSubheadline: z.string().default(""),
  heroCtaLabel: z.string().default("Lihat Katalog"),
  heroProductId: z.string().optional(),
  trustItems: z.array(
    z.object({
      id: z.string().optional(),
      title: z.string().trim().min(1, "Judul keunggulan wajib diisi."),
      description: z.string().default(""),
    }),
  ),
  footerDescription: z.string().default(""),
  footerCopyright: z.string().default(""),
  storeFaqs: z
    .array(
      z.object({
        id: z.string().optional(),
        question: z.string().trim().min(1, "Pertanyaan FAQ wajib diisi."),
        answer: z.string().trim().min(1, "Jawaban FAQ wajib diisi."),
      }),
    )
    .default([]),
});

export async function PUT(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const body: unknown = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Pengaturan situs tidak valid." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const heroNumId = input.heroProductId ? toNumericId(input.heroProductId) : null;
    const payload = await getPayloadClient();

    const saved = await payload.updateGlobal({
      slug: "site-settings",
      data: {
        brandName: input.brandName,
        siteTitle: input.siteTitle,
        tagline: input.tagline,
        metaDescription: input.metaDescription,
        whatsappNumber: input.whatsappNumber,
        whatsappMessage: input.whatsappMessage,
        businessEmail: input.businessEmail || undefined,
        storeAddress: input.storeAddress,
        operatingHours: input.operatingHours,
        socialInstagram: input.socialInstagram,
        socialTiktok: input.socialTiktok,
        socialTokopedia: input.socialTokopedia,
        socialShopee: input.socialShopee,
        announcementText: input.announcementText,
        announcementActive: input.announcementActive,
        promoStrip: input.promoStrip,
        heroBadge: input.heroBadge,
        heroHeadline: input.heroHeadline,
        heroSubheadline: input.heroSubheadline,
        heroCtaLabel: input.heroCtaLabel,
        heroProduct: heroNumId,
        trustItems: input.trustItems.map((t) => ({
          title: t.title,
          description: t.description,
        })),
        footerDescription: input.footerDescription,
        footerCopyright: input.footerCopyright,
        storeFaqs: input.storeFaqs.map((f) => ({
          question: f.question,
          answer: f.answer,
        })),
      },
    });

    revalidateStoreAndAdmin();
    return NextResponse.json({
      siteSettings: mapSiteSettings(saved as unknown as Record<string, unknown>),
    });
  } catch (err) {
    return apiError(err, "Gagal memperbarui pengaturan situs.");
  }
}
