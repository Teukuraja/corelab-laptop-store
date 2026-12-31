import { NextResponse } from "next/server";
import { z } from "zod";

import { mapReview } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  fetchAdminSnapshot,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

const patchReviewSchema = z.object({
  verified: z.boolean(),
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
    if (numId === null) return NextResponse.json({ error: "ID ulasan tidak valid." }, { status: 400 });

    const body: unknown = await request.json();
    const parsed = patchReviewSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Data tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    const updated = await payload.update({
      collection: "reviews",
      id: numId,
      data: { verified: parsed.data.verified },
    });

    revalidateStoreAndAdmin();
    return NextResponse.json({ review: mapReview(updated as unknown as Record<string, unknown>) });
  } catch (err) {
    return apiError(err, "Gagal memperbarui ulasan.");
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
    if (numId === null) return NextResponse.json({ error: "ID ulasan tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    await payload.delete({ collection: "reviews", id: numId });
    revalidateStoreAndAdmin();
    const snapshot = await fetchAdminSnapshot(payload);
    return NextResponse.json({ ok: true, id: String(numId), products: snapshot.products });
  } catch (err) {
    return apiError(err, "Gagal menghapus ulasan.");
  }
}
