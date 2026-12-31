import type { CollectionConfig, PayloadRequest } from "payload";

import { nextOrderCode } from "@/lib/format";
import { ORDER_STATUSES, ORDER_STATUS_LABEL } from "@/lib/store-config";

interface OrderItemRow {
  product?: string | number | { id: string | number } | null;
  productSlug?: string;
  variantId?: string;
  sku?: string;
  quantity?: number;
}

interface ProductVariantRow {
  id?: string | null;
  sku: string;
  label?: string | null;
  ramGB: number;
  storageGB: number;
  price: number;
  originalPrice?: number | null;
  stock: number;
}

function extractRelId(rel: unknown): string | number | null {
  if (typeof rel === "string" || typeof rel === "number") return rel;
  if (rel && typeof rel === "object" && "id" in rel) {
    const id = (rel as { id: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return id;
  }
  return null;
}

function generateTrackingNumber(courier: string): string {
  const prefix = courier.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "FLP";
  return `${prefix}${Date.now().toString().slice(-10)}`;
}

async function adjustStockForOrder(
  items: OrderItemRow[],
  direction: 1 | -1,
  req: PayloadRequest,
) {
  if (!Array.isArray(items) || items.length === 0) return;

  const grouped = new Map<string, { productRef: string | number | null; slug?: string; rows: OrderItemRow[] }>();
  for (const item of items) {
    const ref = extractRelId(item.product);
    const key = ref !== null ? `id:${ref}` : item.productSlug ? `slug:${item.productSlug}` : "";
    if (!key) continue;
    const bucket = grouped.get(key) ?? {
      productRef: ref,
      slug: item.productSlug,
      rows: [],
    };
    bucket.rows.push(item);
    grouped.set(key, bucket);
  }

  for (const entry of grouped.values()) {
    try {
      let productDoc: { id: string | number; variants?: ProductVariantRow[] } | null = null;
      if (entry.productRef !== null) {
        productDoc = (await req.payload.findByID({
          collection: "products",
          id: entry.productRef,
          depth: 0,
          overrideAccess: true,
          req,
        })) as unknown as { id: string | number; variants?: ProductVariantRow[] };
      } else if (entry.slug) {
        const res = await req.payload.find({
          collection: "products",
          where: { slug: { equals: entry.slug } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
          req,
        });
        productDoc = (res.docs[0] as unknown as { id: string | number; variants?: ProductVariantRow[] }) ?? null;
      }

      if (!productDoc || !Array.isArray(productDoc.variants)) continue;

      let changed = false;
      const updatedVariants = productDoc.variants.map((v) => {
        const qty = entry.rows
          .filter(
            (row) =>
              (row.variantId && v.id === row.variantId) ||
              (row.sku && v.sku.toUpperCase() === row.sku.toUpperCase()),
          )
          .reduce((sum, row) => sum + Number(row.quantity ?? 0), 0);
        if (qty <= 0) return v;
        changed = true;
        return { ...v, stock: Math.max(0, Number(v.stock ?? 0) + direction * qty) };
      });

      if (changed) {
        await req.payload.update({
          collection: "products",
          id: productDoc.id,
          data: { variants: updatedVariants },
          overrideAccess: true,
          req,
          context: { skipProductSync: true },
        });
      }
    } catch {
      // Abaikan jika produk historis sudah dihapus dari katalog.
    }
  }
}

export const Orders: CollectionConfig = {
  slug: "orders",
  access: {
    // Jangan buka PII pesanan ke REST API publik; /lacak-pesanan & /api/store/orders/[code] memakai Local API.
    read: ({ req }) => Boolean(req.user),
  },
  admin: {
    useAsTitle: "orderCode",
    defaultColumns: ["orderCode", "status", "total", "paymentMethod", "createdAt"],
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        if (!data) return data;
        if (operation === "create" && !data.orderCode) {
          const existing = await req.payload.find({
            collection: "orders",
            sort: "-createdAt",
            limit: 1000,
            pagination: false,
            depth: 0,
            overrideAccess: true,
            req,
          });
          const codes = (existing.docs as Array<{ orderCode?: string }>).map((d) => ({
            orderCode: String(d.orderCode ?? ""),
          }));
          return { ...data, orderCode: nextOrderCode(codes) };
        }
        return data;
      },
    ],
    beforeChange: [
      ({ data, originalDoc }) => {
        if (!data) return data;
        const next = { ...data };
        const status = next.status ?? originalDoc?.status;
        const shipping = { ...(originalDoc?.shipping ?? {}), ...(next.shipping ?? {}) };
        const needsTracking =
          (status === "shipped" || status === "completed") && !shipping.trackingNumber;
        if (needsTracking) {
          shipping.trackingNumber = generateTrackingNumber(String(shipping.courier ?? "FLP"));
          next.shipping = shipping;
        }
        return next;
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        if (req.context?.skipOrderStockSync) return;
        const items = (doc.items ?? []) as OrderItemRow[];

        if (operation === "create" && doc.status !== "cancelled") {
          await adjustStockForOrder(items, -1, req);
          return;
        }

        if (operation === "update" && previousDoc) {
          if (previousDoc.status !== "cancelled" && doc.status === "cancelled") {
            await adjustStockForOrder(items, 1, req);
          } else if (previousDoc.status === "cancelled" && doc.status !== "cancelled") {
            await adjustStockForOrder(items, -1, req);
          }
        }
      },
    ],
  },
  fields: [
    {
      name: "orderCode",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: "Kode Pesanan",
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "pending",
      index: true,
      options: ORDER_STATUSES.map((s) => ({
        label: ORDER_STATUS_LABEL[s],
        value: s,
      })),
    },
    {
      name: "customer",
      type: "group",
      label: "Data Pelanggan",
      fields: [
        { name: "name", type: "text", required: true, label: "Nama Lengkap" },
        { name: "phone", type: "text", required: true, label: "Nomor HP" },
        { name: "email", type: "email", required: true, label: "Email" },
        { name: "address", type: "textarea", required: true, label: "Alamat" },
        { name: "city", type: "text", required: true, label: "Kota / Kabupaten" },
        { name: "notes", type: "textarea", label: "Catatan" },
      ],
    },
    {
      name: "shipping",
      type: "group",
      label: "Pengiriman",
      fields: [
        { name: "courier", type: "text", required: true, label: "Kurir" },
        { name: "service", type: "text", required: true, label: "Layanan" },
        { name: "cost", type: "number", required: true, defaultValue: 0, min: 0, label: "Ongkir (Rp)" },
        { name: "trackingNumber", type: "text", label: "Nomor Resi" },
      ],
    },
    {
      name: "paymentMethod",
      type: "text",
      required: true,
      label: "Metode Pembayaran",
    },
    {
      name: "items",
      type: "array",
      required: true,
      minRows: 1,
      label: "Daftar Barang",
      fields: [
        {
          name: "product",
          type: "relationship",
          relationTo: "products",
          label: "Relasi Produk (opsional)",
        },
        { name: "productIdSnapshot", type: "text", label: "Snapshot ID Produk" },
        { name: "productSlug", type: "text", required: true },
        { name: "productName", type: "text", required: true },
        { name: "variantId", type: "text", required: true },
        { name: "variantLabel", type: "text", required: true },
        { name: "sku", type: "text", required: true },
        { name: "unitPrice", type: "number", required: true, min: 0 },
        { name: "quantity", type: "number", required: true, min: 1 },
        { name: "imageUrl", type: "text", defaultValue: "" },
      ],
    },
    {
      name: "couponCode",
      type: "text",
      label: "Kode Kupon",
    },
    {
      name: "subtotal",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: "discount",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
    },
    {
      name: "total",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
    },
  ],
};
