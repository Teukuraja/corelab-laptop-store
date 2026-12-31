import { NextResponse } from "next/server";
import { z } from "zod";

import { mapCategory } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";
import { slugify } from "@/lib/format";

const categoryInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nama kategori wajib diisi."),
  description: z.string().trim().optional(),
  order: z.number().int().min(0).optional(),
});

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const body: unknown = await request.json();
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid." },
        { status: 400 },
      );
    }

    const { id, name, description, order } = parsed.data;
    const slug = slugify(name);
    if (!slug) return NextResponse.json({ error: "Nama kategori tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    const existingId = id ? toNumericId(id) : null;

    const allCats = await payload.find({
      collection: "categories",
      limit: 200,
      pagination: false,
      depth: 0,
    });
    if (allCats.docs.some((c) => c.slug === slug && c.id !== existingId)) {
      return NextResponse.json({ error: `Kategori ${name} sudah ada.` }, { status: 409 });
    }

    const nextOrder =
      order ?? Math.max(0, ...allCats.docs.map((c) => Number(c.order ?? 0))) + 1;

    const saved = existingId
      ? await payload.update({
          collection: "categories",
          id: existingId,
          data: {
            name,
            slug,
            description: description ?? "",
            ...(order !== undefined ? { order } : {}),
          },
        })
      : await payload.create({
          collection: "categories",
          data: { name, slug, description: description ?? "", order: nextOrder },
        });

    revalidateStoreAndAdmin();
    return NextResponse.json(
      { category: mapCategory(saved as unknown as Record<string, unknown>) },
      { status: existingId ? 200 : 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal menyimpan kategori.");
  }
}
