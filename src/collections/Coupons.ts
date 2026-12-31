import { APIError, type CollectionConfig } from "payload";

export const Coupons: CollectionConfig = {
  slug: "coupons",
  access: {
    read: () => true,
  },
  admin: {
    useAsTitle: "code",
    defaultColumns: ["code", "type", "value", "minSpend", "isActive"],
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data) return data;
        const next = { ...data };
        if (typeof data.code === "string") {
          next.code = data.code.trim().toUpperCase().replace(/\s+/g, "");
        }
        const value = Number(next.value ?? 0);
        if (!(value > 0)) {
          throw new APIError("Nilai potongan kupon harus lebih dari 0.", 400);
        }
        if (next.type === "percent" && value > 100) {
          throw new APIError("Nilai diskon persen harus antara 1 dan 100.", 400);
        }
        return next;
      },
    ],
  },
  fields: [
    {
      name: "code",
      type: "text",
      required: true,
      unique: true,
      index: true,
      label: "Kode Kupon",
    },
    {
      name: "type",
      type: "select",
      required: true,
      defaultValue: "nominal",
      label: "Tipe Diskon",
      options: [
        { label: "Nominal (Rp)", value: "nominal" },
        { label: "Persen (%)", value: "percent" },
      ],
    },
    {
      name: "value",
      type: "number",
      required: true,
      min: 1,
      label: "Nilai",
    },
    {
      name: "minSpend",
      type: "number",
      required: true,
      defaultValue: 0,
      min: 0,
      label: "Minimal Belanja (Rp)",
    },
    {
      name: "maxDiscount",
      type: "number",
      min: 1,
      label: "Maksimal Potongan (Rp, opsional untuk persen)",
    },
    {
      name: "isActive",
      type: "checkbox",
      defaultValue: true,
      label: "Aktif",
    },
    {
      name: "description",
      type: "textarea",
      label: "Deskripsi",
    },
  ],
};
