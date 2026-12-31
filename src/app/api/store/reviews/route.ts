import { NextResponse } from "next/server";
import { z } from "zod";

import { mapProduct, mapReview } from "@/lib/cms-mapper";
import {
  apiError,
  getCoreLabPayload,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";

const reviewSchema = z.object({
  productId: z.string().trim().min(1),
  authorName: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  rating: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  comment: z.string().trim().min(10, "Ulasan minimal 10 karakter.").max(1000),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data ulasan tidak valid." },
        { status: 400 },
      );
    }

    const numId = toNumericId(parsed.data.productId);
    if (numId === null) {
      return NextResponse.json({ error: "Produk tidak valid." }, { status: 400 });
    }

    const payload = await getCoreLabPayload();
    const prod = await payload.findByID({
      collection: "products",
      id: numId,
      depth: 0,
    });
    if (!prod || prod.status !== "published") {
      return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
    }

    const created = await payload.create({
      collection: "reviews",
      data: {
        product: numId,
        authorName: parsed.data.authorName,
        rating: parsed.data.rating,
        comment: parsed.data.comment,
        verified: false,
      },
    });

    const refreshedProduct = await payload.findByID({
      collection: "products",
      id: numId,
      depth: 2,
    });

    revalidateStoreAndAdmin(prod.slug);

    return NextResponse.json(
      {
        review: mapReview(created as unknown as Record<string, unknown>),
        product: mapProduct(refreshedProduct as unknown as Record<string, unknown>),
      },
      { status: 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal mengirim ulasan.");
  }
}
