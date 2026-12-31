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

const patchSchema = z.object({
  status: z.enum(["published", "draft"]).optional(),
  isFeatured: z.boolean().optional(),
  isNew: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const numId = toNumericId(id);
    if (numId === null) return NextResponse.json({ error: "ID produk tidak valid." }, { status: 400 });

    const body: unknown = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Patch produk tidak valid." }, { status: 400 });
    }

    const payload = await getCoreLabPayload();
    const updated = await payload.update({
      collection: "products",
      id: numId,
      data: parsed.data,
      depth: 2,
      context: { skipProductSync: true },
    });

    revalidateStoreAndAdmin(updated.slug);
    return NextResponse.json({ product: mapProduct(updated as unknown as Record<string, unknown>) });
  } catch (err) {
    return apiError(err, "Gagal memperbarui status produk.");
  }
}

export async function DELETE(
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
    const deleted = await payload.delete({ collection: "products", id: numId });

    revalidateStoreAndAdmin(deleted.slug);
    return NextResponse.json({ ok: true, id: String(numId) });
  } catch (err) {
    return apiError(err, "Gagal menghapus produk.");
  }
}
