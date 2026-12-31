import { revalidatePath } from "next/cache";
import type { GlobalConfig } from "payload";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Pengaturan Situs",
  access: {
    read: () => true,
  },
  hooks: {
    afterChange: [
      ({ doc }) => {
        try {
          revalidatePath("/", "layout");
        } catch {
          // Diabaikan saat dipanggil dari script CLI di luar konteks request Next.js
        }
        return doc;
      },
    ],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Identitas & SEO",
          fields: [
            {
              name: "brandName",
              type: "text",
              required: true,
              defaultValue: "FLAPTOP",
              label: "Nama Brand",
            },
            {
              name: "siteTitle",
              type: "text",
              required: true,
              defaultValue: "FLAPTOP — Toko Laptop Pilihan",
              label: "Judul Tab Browser (Site Title)",
            },
            {
              name: "tagline",
              type: "text",
              defaultValue: "Toko laptop terkurasi dengan spesifikasi jujur dan garansi resmi.",
              label: "Tagline Toko",
            },
            {
              name: "metaDescription",
              type: "textarea",
              defaultValue:
                "FLAPTOP menjual laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa dengan garansi resmi 2 tahun dan konsultasi spesifikasi gratis.",
              label: "Deskripsi Meta SEO",
            },
          ],
        },
        {
          label: "Kontak & Sosial Media",
          fields: [
            {
              name: "whatsappNumber",
              type: "text",
              defaultValue: "6281234567890",
              label: "Nomor WhatsApp Admin (format 628xxx)",
            },
            {
              name: "whatsappMessage",
              type: "textarea",
              defaultValue:
                "Halo Admin FLAPTOP, saya ingin konsultasi pilihan laptop yang sesuai kebutuhan saya.",
              label: "Template Pesan WhatsApp Default",
            },
            {
              name: "businessEmail",
              type: "email",
              defaultValue: "admin@flaptop.store",
              label: "Email Bisnis",
            },
            {
              name: "storeAddress",
              type: "textarea",
              defaultValue: "Jakarta Selatan, Indonesia",
              label: "Alamat Toko",
            },
            {
              name: "operatingHours",
              type: "text",
              defaultValue: "Senin – Sabtu, 09.00 – 20.00 WIB",
              label: "Jam Operasional",
            },
            {
              name: "socialInstagram",
              type: "text",
              defaultValue: "https://instagram.com/flaptop.store",
              label: "Link Instagram",
            },
            {
              name: "socialTiktok",
              type: "text",
              defaultValue: "https://tiktok.com/@flaptop.store",
              label: "Link TikTok",
            },
            {
              name: "socialTokopedia",
              type: "text",
              defaultValue: "https://tokopedia.com/flaptopstore",
              label: "Link Tokopedia",
            },
            {
              name: "socialShopee",
              type: "text",
              defaultValue: "https://shopee.co.id/flaptopstore",
              label: "Link Shopee",
            },
          ],
        },
        {
          label: "Konten Beranda & Footer",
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
              label: "Keunggulan & Garansi Toko",
              fields: [
                { name: "title", type: "text", required: true, label: "Judul" },
                { name: "description", type: "textarea", required: true, label: "Deskripsi" },
              ],
            },
            {
              name: "footerDescription",
              type: "textarea",
              defaultValue:
                "Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis sebelum membeli.",
              label: "Teks Deskripsi Footer",
            },
            {
              name: "footerCopyright",
              type: "text",
              defaultValue: "© 2026 FLAPTOP. Toko laptop terkurasi dengan garansi resmi.",
              label: "Teks Copyright Footer",
            },
          ],
        },
        {
          label: "FAQ Toko",
          fields: [
            {
              name: "storeFaqs",
              type: "array",
              label: "Daftar FAQ Toko",
              fields: [
                { name: "question", type: "text", required: true, label: "Pertanyaan" },
                { name: "answer", type: "textarea", required: true, label: "Jawaban" },
              ],
            },
          ],
        },
      ],
    },
  ],
};
