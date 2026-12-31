import type { GlobalConfig } from "payload";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Pengaturan Situs",
  access: {
    read: () => true,
  },
  fields: [
    {
      name: "announcementText",
      type: "text",
      defaultValue: "Gratis ongkir se-Indonesia untuk belanja di atas Rp 15.000.000",
      label: "Teks Bar Pengumuman",
    },
    {
      name: "announcementActive",
      type: "checkbox",
      defaultValue: true,
      label: "Tampilkan Bar Pengumuman",
    },
    {
      name: "promoStrip",
      type: "text",
      defaultValue:
        "Pakai kode CORE10 untuk diskon 10% atau HEMAT500 untuk potongan Rp 500.000",
      label: "Strip Promo",
    },
    {
      name: "heroBadge",
      type: "text",
      defaultValue: "Rilis Baru",
      label: "Badge Hero",
    },
    {
      name: "heroHeadline",
      type: "text",
      required: true,
      defaultValue: "Laptop yang tepat, tanpa tebak-tebakan.",
      label: "Headline Hero",
    },
    {
      name: "heroSubheadline",
      type: "textarea",
      defaultValue:
        "Koleksi terkurasi dari enam merek terbaik, lengkap dengan spesifikasi jujur, garansi resmi 2 tahun, dan konsultasi gratis sebelum membeli.",
      label: "Subheadline Hero",
    },
    {
      name: "heroCtaLabel",
      type: "text",
      defaultValue: "Lihat Katalog",
      label: "Label Tombol Utama",
    },
    {
      name: "heroProduct",
      type: "relationship",
      relationTo: "products",
      label: "Laptop Sorotan Hero",
    },
    {
      name: "trustItems",
      type: "array",
      label: "Jaminan CoreLab",
      fields: [
        { name: "title", type: "text", required: true, label: "Judul" },
        { name: "description", type: "textarea", required: true, label: "Deskripsi" },
      ],
    },
  ],
};
