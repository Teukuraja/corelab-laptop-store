import { NextResponse } from "next/server";
import { z } from "zod";

import { mapCoupon, mapOrder, mapProduct } from "@/lib/cms-mapper";
import {
  NO_STORE_HEADERS,
  apiError,
  fetchStorefrontSnapshot,
  getPayloadClient,
  revalidateStoreAndAdmin,
  toNumericId,
} from "@/lib/cms-server";
import { evaluateCoupon, shippingCost } from "@/lib/format";
import { COURIERS, PAYMENT_METHODS } from "@/lib/store-config";

export const dynamic = "force-dynamic";

const checkoutSchema = z.object({
  customer: z.object({
    name: z.string().trim().min(3, "Isi nama lengkap penerima."),
    phone: z.string().trim().regex(/^[0-9+\-\s]{9,16}$/, "Nomor HP tidak valid."),
    email: z.string().trim().email("Alamat email tidak valid."),
    address: z.string().trim().min(10, "Isi alamat lengkap penerima."),
    city: z.string().trim().min(3, "Isi kota/kabupaten tujuan."),
    notes: z.string().trim().max(500).optional(),
  }),
  courier: z.object({
    courier: z.string().trim().min(1),
    service: z.string().trim().min(1),
    cost: z.number().finite().min(0),
  }),
  paymentMethod: z.string().trim().min(1),
  couponCode: z.string().trim().nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        variantId: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, "Keranjang masih kosong."),
});

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data checkout tidak valid." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const matchedCourier = COURIERS.find(
      (c) => c.courier === input.courier.courier && c.service === input.courier.service,
    );
    const verifiedCourierCost = matchedCourier?.cost ?? input.courier.cost;
    const verifiedPayment = PAYMENT_METHODS.includes(
      input.paymentMethod as (typeof PAYMENT_METHODS)[number],
    )
      ? input.paymentMethod
      : PAYMENT_METHODS[0];

    const payload = await getPayloadClient();
    const [productsRes, couponsRes] = await Promise.all([
      payload.find({
        collection: "products",
        where: { status: { equals: "published" } },
        limit: 500,
        pagination: false,
        depth: 2,
      }),
      payload.find({ collection: "coupons", limit: 200, pagination: false, depth: 0 }),
    ]);

    const products = (productsRes.docs as unknown as Record<string, unknown>[]).map(mapProduct);
    const coupons = (couponsRes.docs as unknown as Record<string, unknown>[]).map(mapCoupon);

    const resolvedItems: Array<{
      productNumId: number;
      productId: string;
      productSlug: string;
      productName: string;
      variantId: string;
      variantLabel: string;
      sku: string;
      unitPrice: number;
      quantity: number;
      imageUrl: string;
    }> = [];

    for (const item of input.items) {
      const product = products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      const numId = toNumericId(item.productId);
      if (!product || !variant || numId === null) {
        return NextResponse.json(
          { error: "Salah satu produk atau varian sudah tidak tersedia." },
          { status: 400 },
        );
      }
      if (item.quantity > variant.stock) {
        return NextResponse.json(
          {
            error: `Stok ${product.name} ${variant.label} tinggal ${variant.stock} unit. Sesuaikan jumlahnya dulu.`,
          },
          { status: 409 },
        );
      }
      resolvedItems.push({
        productNumId: numId,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        variantId: variant.id,
        variantLabel: variant.label,
        sku: variant.sku,
        unitPrice: variant.price,
        quantity: item.quantity,
        imageUrl: product.images[0]?.url ?? "",
      });
    }

    const subtotal = resolvedItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const couponEval = input.couponCode
      ? evaluateCoupon(input.couponCode, coupons, subtotal)
      : null;
    const discount = couponEval?.ok ? couponEval.discount : 0;
    const shipCost = shippingCost(subtotal - discount, verifiedCourierCost);
    const total = subtotal - discount + shipCost;

    const created = await payload.create({
      collection: "orders",
      overrideAccess: true,
      data: {
        orderCode: "",
        status: "pending",
        customer: {
          name: input.customer.name,
          phone: input.customer.phone,
          email: input.customer.email,
          address: input.customer.address,
          city: input.customer.city,
          notes: input.customer.notes ?? "",
        },
        shipping: {
          courier: matchedCourier?.courier ?? input.courier.courier,
          service: matchedCourier?.service ?? input.courier.service,
          cost: shipCost,
        },
        paymentMethod: verifiedPayment,
        items: resolvedItems.map((i) => ({
          product: i.productNumId,
          productIdSnapshot: i.productId,
          productSlug: i.productSlug,
          productName: i.productName,
          variantId: i.variantId,
          variantLabel: i.variantLabel,
          sku: i.sku,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          imageUrl: i.imageUrl,
        })),
        ...(couponEval?.ok && couponEval.coupon ? { couponCode: couponEval.coupon.code } : {}),
        subtotal,
        discount,
        total,
      },
    });

    revalidateStoreAndAdmin();
    for (const item of resolvedItems) {
      revalidateStoreAndAdmin(item.productSlug);
    }

    const order = mapOrder(created as unknown as Record<string, unknown>);
    const snapshot = await fetchStorefrontSnapshot(payload);
    return NextResponse.json({ order, snapshot }, { status: 201, headers: NO_STORE_HEADERS });
  } catch (err) {
    return apiError(err, "Gagal memproses pesanan.");
  }
}
