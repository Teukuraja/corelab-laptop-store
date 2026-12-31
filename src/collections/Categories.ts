import { APIError, type CollectionConfig } from "payload";

import { slugify } from "@/lib/format";

export const Categories: CollectionConfig = {
  slug: "categories",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "slug", "order", "updatedAt"],
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data;
        const name = typeof data.name === "string" ? data.name.trim() : "";
        const rawSlug = typeof data.slug === "string" && data.slug.trim() ? data.slug : name;
        return {
          ...data,
          ...(name ? { name } : {}),
          ...(rawSlug ? { slug: slugify(rawSlug) } : {}),
        };
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        if (req.context?.skipIntegrityCheck) return;
        const { totalDocs } = await req.payload.count({
          collection: "products",
          where: { category: { equals: id } },
          req,
        });
        if (totalDocs > 0) {
          throw new APIError(
            `Kategori masih dipakai ${totalDocs} produk. Pindahkan produknya terlebih dahulu.`,
            400,
          );
        }
      },
    ],
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      label: "Nama Kategori",
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
    },
    {
      name: "description",
      type: "textarea",
      label: "Deskripsi",
    },
    {
      name: "order",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      label: "Urutan",
    },
  ],
};
