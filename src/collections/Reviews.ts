import type { CollectionConfig, PayloadRequest } from "payload";

function extractId(rel: unknown): string | number | null {
  if (typeof rel === "string" || typeof rel === "number") return rel;
  if (rel && typeof rel === "object" && "id" in rel) {
    const id = (rel as { id: unknown }).id;
    if (typeof id === "string" || typeof id === "number") return id;
  }
  return null;
}

async function syncProductRating(productId: string | number, req: PayloadRequest) {
  try {
    const res = await req.payload.find({
      collection: "reviews",
      where: { product: { equals: productId } },
      limit: 1000,
      pagination: false,
      depth: 0,
      req,
    });
    const docs = res.docs as Array<{ rating?: number }>;
    const reviewCount = docs.length;
    const rating =
      reviewCount > 0
        ? Math.round((docs.reduce((sum, r) => sum + Number(r.rating ?? 0), 0) / reviewCount) * 10) /
          10
        : 0;

    await req.payload.update({
      collection: "products",
      id: productId,
      data: { rating, reviewCount },
      req,
      context: { skipProductSync: true },
    });
  } catch {
    // Abaikan bila produk induk sedang dihapus bersamaan.
  }
}

export const Reviews: CollectionConfig = {
  slug: "reviews",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "authorName",
    defaultColumns: ["authorName", "product", "rating", "verified", "createdAt"],
  },
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        if (req.context?.skipRatingSync) return;
        const currentProductId = extractId(doc.product);
        if (currentProductId !== null) {
          await syncProductRating(currentProductId, req);
        }
        const prevProductId = extractId(previousDoc?.product);
        if (prevProductId !== null && prevProductId !== currentProductId) {
          await syncProductRating(prevProductId, req);
        }
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        if (req.context?.skipRatingSync) return;
        const productId = extractId(doc.product);
        if (productId !== null) {
          await syncProductRating(productId, req);
        }
      },
    ],
  },
  fields: [
    {
      name: "product",
      type: "relationship",
      relationTo: "products",
      required: true,
      index: true,
      label: "Produk",
    },
    {
      name: "authorName",
      type: "text",
      required: true,
      label: "Nama Penulis",
    },
    {
      name: "rating",
      type: "number",
      required: true,
      min: 1,
      max: 5,
      label: "Rating (1–5)",
    },
    {
      name: "comment",
      type: "textarea",
      required: true,
      label: "Ulasan",
    },
    {
      name: "verified",
      type: "checkbox",
      defaultValue: false,
      label: "Pembeli Terverifikasi",
    },
  ],
};
