import { NextResponse } from "next/server";

import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const { id } = await context.params;
    const numId = toNumericId(id);
    if (numId === null) return NextResponse.json({ error: "ID kategori tidak valid." }, { status: 400 });

    const payload = await getCoreLabPayload();
    await payload.delete({ collection: "categories", id: numId });
    revalidateStoreAndAdmin();
    return NextResponse.json({ ok: true, id: String(numId) });
  } catch (err) {
    return apiError(err, "Gagal menghapus kategori.");
  }
}
