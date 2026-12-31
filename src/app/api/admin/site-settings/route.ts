import { NextResponse } from "next/server";
import { z } from "zod";

import { mapSiteSettings } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

const settingsSchema = z.object({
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
      title: z.string().trim().min(1),
      description: z.string().default(""),
    }),
  ),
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
    const payload = await getCoreLabPayload();

    const saved = await payload.updateGlobal({
      slug: "site-settings",
      data: {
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
      },
    });

    revalidateStoreAndAdmin();
    return NextResponse.json({
      siteSettings: mapSiteSettings(saved as unknown as Record<string, unknown>),
    });
  } catch (err) {
    return apiError(err, "Gagal memperbarui pengaturan beranda.");
  }
}
