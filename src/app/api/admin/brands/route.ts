import { NextResponse } from "next/server";
import { z } from "zod";

import { mapBrand } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";
import { slugify } from "@/lib/format";

const brandInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Nama merek wajib diisi."),
  description: z.string().trim().optional(),
});

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const body: unknown = await request.json();
    const parsed = brandInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data merek tidak valid." },
        { status: 400 },
      );
    }

    const { id, name, description } = parsed.data;
    const slug = slugify(name);
    if (!slug) return NextResponse.json({ error: "Nama merek tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    const existingId = id ? toNumericId(id) : null;

    const dup = await payload.find({
      collection: "brands",
      where: { slug: { equals: slug } },
      limit: 2,
      depth: 0,
    });
    if (dup.docs.some((b) => b.id !== existingId)) {
      return NextResponse.json({ error: `Merek ${name} sudah ada.` }, { status: 409 });
    }

    const saved = existingId
      ? await payload.update({
          collection: "brands",
          id: existingId,
          data: { name, slug, description: description ?? "" },
        })
      : await payload.create({
          collection: "brands",
          data: { name, slug, description: description ?? "" },
        });

    revalidateStoreAndAdmin();
    return NextResponse.json(
      { brand: mapBrand(saved as unknown as Record<string, unknown>) },
      { status: existingId ? 200 : 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal menyimpan merek.");
  }
}
