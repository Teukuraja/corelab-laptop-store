import { NextResponse } from "next/server";
import { z } from "zod";

import { mapOrder } from "@/lib/cms-mapper";
import {
  NO_STORE_HEADERS,
  apiError,
  assertAdminApiAuth,
  fetchAdminSnapshot,
  getPayloadClient,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";
import { ORDER_STATUSES } from "@/lib/store-config";

export const dynamic = "force-dynamic";

const updateOrderSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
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
    if (numId === null) return NextResponse.json({ error: "ID pesanan tidak valid." }, { status: 400 });

    const body: unknown = await request.json();
    const parsed = updateOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Perubahan status pesanan tidak valid." }, { status: 400 });
    }

    const payload = await getPayloadClient();
    const existing = await payload.findByID({
      collection: "orders",
      id: numId,
      depth: 0,
      overrideAccess: true,
    });
    if (!existing) return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });

    const updated = await payload.update({
      collection: "orders",
      id: numId,
      overrideAccess: true,
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.trackingNumber !== undefined
          ? {
              shipping: {
                courier: existing.shipping.courier,
                service: existing.shipping.service,
                cost: existing.shipping.cost,
                trackingNumber: parsed.data.trackingNumber,
              },
            }
          : {}),
      },
    });

    revalidateStoreAndAdmin();
    const snapshot = await fetchAdminSnapshot(payload);
    return NextResponse.json(
      {
        order: mapOrder(updated as unknown as Record<string, unknown>),
        products: snapshot.products,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    return apiError(err, "Gagal memperbarui pesanan.");
  }
}
