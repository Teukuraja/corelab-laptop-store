import type { CollectionConfig } from "payload";

import { slugify, variantLabel } from "@/lib/format";
import { CPU_SERIES, GPU_SERIES } from "@/lib/store-config";

interface RawVariant {
  id?: string;
  sku?: string;
  label?: string;
  ramGB?: number;
  storageGB?: number;
  price?: number;
  originalPrice?: number | null;
  stock?: number;
}

export const Products: CollectionConfig = {
  slug: "products",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "brand", "status", "basePrice", "isFeatured", "isNew"],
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
    beforeChange: [
      ({ data, req }) => {
        if (!data || req.context?.skipProductSync) return data;

        const next = { ...data };
        if (Array.isArray(data.variants)) {
          const variants = (data.variants as RawVariant[]).map((v) => {
            const ramGB = Number(v.ramGB ?? 0);
            const storageGB = Number(v.storageGB ?? 0);
            const price = Math.max(0, Math.round(Number(v.price ?? 0)));
            const stock = Math.max(0, Math.floor(Number(v.stock ?? 0)));
            return {
              ...v,
              sku: typeof v.sku === "string" ? v.sku.trim().toUpperCase() : "",
              label: ramGB > 0 && storageGB > 0 ? variantLabel(ramGB, storageGB) : v.label ?? "",
              ramGB,
              storageGB,
              price,
              stock,
            };
          });
          next.variants = variants;
          const prices = variants.map((v) => v.price).filter((p) => Number.isFinite(p) && p > 0);
          if (prices.length > 0) {
            next.basePrice = Math.min(...prices);
          }
        }
        return next;
      },
    ],
    afterDelete: [
      async ({ id, req }) => {
        if (req.context?.skipCascadeDelete) return;
        await req.payload.delete({
          collection: "reviews",
          where: { product: { equals: id } },
          req,
          context: { skipRatingSync: true },
        });
      },
    ],
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      label: "Nama Produk",
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
    },
    {
      name: "brand",
      type: "relationship",
      relationTo: "brands",
      required: true,
      index: true,
      label: "Merek",
    },
    {
      name: "category",
      type: "relationship",
      relationTo: "categories",
      required: true,
      index: true,
      label: "Kategori",
    },
    {
      name: "tagline",
      type: "text",
      defaultValue: "",
    },
    {
      name: "description",
      type: "textarea",
      defaultValue: "",
      label: "Deskripsi",
    },
    {
      name: "status",
      type: "select",
      required: true,
      defaultValue: "draft",
      index: true,
      options: [
        { label: "Published", value: "published" },
        { label: "Draft", value: "draft" },
      ],
    },
    {
      name: "isFeatured",
      type: "checkbox",
      defaultValue: false,
      label: "Pilihan Unggulan",
    },
    {
      name: "isNew",
      type: "checkbox",
      defaultValue: false,
      label: "Rilis Terbaru",
    },
    {
      name: "images",
      type: "array",
      label: "Gambar Produk",
      fields: [
        {
          name: "media",
          type: "upload",
          relationTo: "media",
          label: "Media (Vercel Blob)",
        },
        {
          name: "externalUrl",
          type: "text",
          label: "URL Eksternal (opsional jika tanpa upload)",
        },
        {
          name: "alt",
          type: "text",
          label: "Teks Alternatif (override)",
        },
      ],
    },
    {
      name: "specs",
      type: "group",
      label: "Spesifikasi",
      fields: [
        { name: "cpu", type: "text", required: true, label: "CPU" },
        {
          name: "cpuSeries",
          type: "select",
          required: true,
          label: "Seri CPU",
          options: CPU_SERIES.map((v) => ({ label: v, value: v })),
        },
        { name: "gpu", type: "text", required: true, label: "GPU" },
        {
          name: "gpuSeries",
          type: "select",
          required: true,
          label: "Seri GPU",
          options: GPU_SERIES.map((v) => ({ label: v, value: v })),
        },
        { name: "displaySizeInch", type: "number", required: true, label: "Ukuran Layar (inci)" },
        { name: "displayRes", type: "text", required: true, label: "Resolusi & Panel" },
        { name: "refreshRateHz", type: "number", required: true, label: "Refresh Rate (Hz)" },
        { name: "weightKg", type: "number", required: true, label: "Berat (kg)" },
        { name: "batteryWh", type: "number", required: true, label: "Baterai (Wh)" },
        { name: "os", type: "text", required: true, label: "Sistem Operasi" },
        {
          name: "ports",
          type: "array",
          label: "Port",
          fields: [{ name: "label", type: "text", required: true }],
        },
      ],
    },
    {
      name: "variants",
      type: "array",
      required: true,
      minRows: 1,
      label: "Varian RAM / SSD",
      fields: [
        { name: "sku", type: "text", required: true, label: "SKU" },
        {
          name: "label",
          type: "text",
          label: "Label Varian",
          admin: { description: "Otomatis dibuat dari RAM & Storage saat disimpan." },
        },
        { name: "ramGB", type: "number", required: true, min: 1, label: "RAM (GB)" },
        { name: "storageGB", type: "number", required: true, min: 1, label: "Storage (GB)" },
        { name: "price", type: "number", required: true, min: 0, label: "Harga (Rp)" },
        { name: "originalPrice", type: "number", min: 0, label: "Harga Coret (opsional)" },
        { name: "stock", type: "number", required: true, min: 0, defaultValue: 0, label: "Stok" },
      ],
    },
    {
      name: "basePrice",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      label: "Harga Mulai (Rp)",
      admin: {
        readOnly: true,
        description: "Otomatis disinkronkan ke harga varian termurah.",
      },
    },
    {
      name: "originalPrice",
      type: "number",
      min: 0,
      label: "Harga Coret Level Produk (opsional)",
    },
    {
      name: "rating",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      max: 5,
      admin: { readOnly: true, description: "Dihitung otomatis dari koleksi Reviews." },
    },
    {
      name: "reviewCount",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      admin: { readOnly: true, description: "Dihitung otomatis dari koleksi Reviews." },
    },
    {
      name: "faqs",
      type: "array",
      label: "Tanya Jawab (FAQ)",
      fields: [
        { name: "question", type: "text", required: true, label: "Pertanyaan" },
        { name: "answer", type: "textarea", required: true, label: "Jawaban" },
      ],
    },
    {
      name: "meta",
      type: "group",
      label: "SEO Metadata",
      fields: [
        { name: "title", type: "text", label: "Meta Title" },
        { name: "description", type: "textarea", label: "Meta Description" },
      ],
    },
  ],
};
