import { NextResponse } from "next/server";
import { z } from "zod";

import { mapCoupon } from "@/lib/cms-mapper";
import {
  apiError,
  assertAdminApiAuth,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

const couponInputSchema = z
  .object({
    id: z.string().optional(),
    code: z.string().trim().min(1, "Kode kupon wajib diisi."),
    type: z.enum(["nominal", "percent"]),
    value: z.number().finite().positive("Nilai potongan harus lebih dari 0."),
    minSpend: z.number().finite().min(0),
    maxDiscount: z.number().finite().positive().optional(),
    isActive: z.boolean(),
    description: z.string().trim().optional(),
  })
  .superRefine((c, ctx) => {
    if (c.type === "percent" && c.value > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["value"],
        message: "Nilai diskon persen harus antara 1 dan 100.",
      });
    }
  });

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const body: unknown = await request.json();
    const parsed = couponInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data kupon tidak valid." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const code = input.code.trim().toUpperCase().replace(/\s+/g, "");
    const payload = await getCoreLabPayload();
    const existingId = input.id ? toNumericId(input.id) : null;

    const dup = await payload.find({
      collection: "coupons",
      where: { code: { equals: code } },
      limit: 2,
      depth: 0,
    });
    if (dup.docs.some((c) => c.id !== existingId)) {
      return NextResponse.json({ error: `Kode ${code} sudah dipakai kupon lain.` }, { status: 409 });
    }

    const data = {
      code,
      type: input.type,
      value: input.value,
      minSpend: input.minSpend,
      maxDiscount: input.type === "percent" ? (input.maxDiscount ?? null) : null,
      isActive: input.isActive,
      description: input.description ?? "",
    };

    const saved = existingId
      ? await payload.update({ collection: "coupons", id: existingId, data })
      : await payload.create({ collection: "coupons", data });

    revalidateStoreAndAdmin();
    return NextResponse.json(
      { coupon: mapCoupon(saved as unknown as Record<string, unknown>) },
      { status: existingId ? 200 : 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal menyimpan kupon.");
  }
}
