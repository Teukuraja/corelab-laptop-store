/**
 * Data awal FLAPTOP 1-ke-1 dengan `src/types/cms.ts` untuk seeding Neon PostgreSQL & Payload CMS.
 */
import { SCHEMA_VERSION, variantLabel } from "@/lib/format";
import type {
  Brand,
  Category,
  CmsExportPayload,
  Coupon,
  CpuSeries,
  GpuSeries,
  MediaItem,
  Order,
  OrderItem,
  Product,
  ProductFaq,
  ProductVariant,
  Review,
  SiteSettings,
} from "@/types/cms";

const SEEDED_AT = "2026-11-01T02:00:00.000Z";

export const PRODUCT_IMAGE_FILES: Record<string, [string, string]> = {
  "acer-swift-go-14": ["acer-swift-go-14-1.jpg", "acer-swift-go-14-2.jpg"],
  "ideapad-slim-5": ["ideapad-slim-5-1.jpg", "ideapad-slim-5-2.jpg"],
  "legion-pro-5i": ["legion-pro-5i-1.jpg", "legion-pro-5i-2.jpg"],
  "macbook-air-13-m3": ["macbook-air-13-m3-1.jpg", "macbook-air-13-m3-2.jpg"],
  "macbook-pro-14-m4": ["macbook-pro-14-m4-1.jpg", "macbook-pro-14-m4-2.jpg"],
  "msi-katana-15": ["msi-katana-15-1.jpg", "msi-katana-15-2.jpg"],
  "msi-stealth-16-ai-studio": ["msi-stealth-16-ai-studio-1.jpg", "msi-stealth-16-ai-studio-2.jpg"],
  "pavilion-aero-13": ["pavilion-aero-13-1.jpg", "pavilion-aero-13-2.jpg"],
  "rog-zephyrus-g14": ["rog-zephyrus-g14-1.jpg", "rog-zephyrus-g14-2.jpg"],
  "spectre-x360-14": ["spectre-x360-14-1.jpg", "spectre-x360-14-2.jpg"],
  "thinkpad-x1-carbon-gen-12": ["thinkpad-x1-carbon-gen-12-1.jpg", "thinkpad-x1-carbon-gen-12-2.jpg"],
  "zenbook-14-oled": ["zenbook-14-oled-1.jpg", "zenbook-14-oled-2.jpg"],
};

const brand = (slug: string, name: string, description: string): Brand => ({
  id: `brand-${slug}`,
  name,
  slug,
  description,
  createdAt: SEEDED_AT,
  updatedAt: SEEDED_AT,
});

export const seedBrands: Brand[] = [
  brand("apple", "Apple", "MacBook dengan chip Apple Silicon yang hemat daya."),
  brand("asus", "ASUS", "Lini ROG untuk gaming dan Zenbook untuk mobilitas."),
  brand("lenovo", "Lenovo", "ThinkPad, Legion, dan IdeaPad untuk segala kebutuhan."),
  brand("hp", "HP", "Spectre dan Pavilion dengan desain premium."),
  brand("msi", "MSI", "Laptop gaming dan kreator berperforma tinggi."),
  brand("acer", "Acer", "Swift yang ringan dengan harga bersahabat."),
];

const category = (slug: string, name: string, description: string, order: number): Category => ({
  id: `cat-${slug}`,
  name,
  slug,
  description,
  order,
  createdAt: SEEDED_AT,
  updatedAt: SEEDED_AT,
});

export const seedCategories: Category[] = [
  category("gaming", "Gaming", "Kartu grafis diskret dan layar refresh rate tinggi.", 1),
  category("ultrabook", "Ultrabook", "Tipis, ringan, dan tahan seharian.", 2),
  category("kreator", "Kreator", "Layar akurat warna untuk desain dan video.", 3),
  category("bisnis", "Bisnis", "Andal, aman, dan nyaman untuk kerja.", 4),
  category("mahasiswa", "Mahasiswa", "Harga terjangkau untuk kuliah dan tugas.", 5),
];

interface VariantInput {
  ram: number;
  storage: number;
  price: number;
  originalPrice?: number;
  stock: number;
}

interface ProductInput {
  n: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  tagline: string;
  description: string;
  skuPrefix: string;
  isFeatured?: boolean;
  isNew?: boolean;
  createdAt: string;
  cpu: string;
  cpuSeries: CpuSeries;
  gpu: string;
  gpuSeries: GpuSeries;
  displaySizeInch: number;
  displayRes: string;
  refreshRateHz: number;
  weightKg: number;
  batteryWh: number;
  os: string;
  ports: string[];
  upgradeNote: string;
  variants: VariantInput[];
}

function buildFaqs(p: ProductInput): ProductFaq[] {
  return [
    {
      id: `faq-${p.n}-1`,
      question: `Apakah ${p.name} bergaransi resmi?`,
      answer:
        "Ya. Semua unit di FLAPTOP bergaransi resmi 2 tahun dari distributor Indonesia dan bisa diklaim di pusat servis resmi di seluruh kota besar.",
    },
    {
      id: `faq-${p.n}-2`,
      question: "Apakah RAM dan SSD bisa di-upgrade sendiri?",
      answer: p.upgradeNote,
    },
    {
      id: `faq-${p.n}-3`,
      question: "Apa saja yang ada di dalam kotak?",
      answer: `Unit ${p.name}, adaptor daya orisinal, kartu garansi, dan buku panduan. Sistem operasi ${p.os} sudah aktif sejak pertama dinyalakan.`,
    },
    {
      id: `faq-${p.n}-4`,
      question: "Berapa lama pengiriman ke kota saya?",
      answer:
        "Pesanan dikemas dengan peti kayu dan asuransi penuh. Jabodetabek 1 hari, Jawa 1–2 hari, luar Jawa 2–4 hari kerja tergantung kurir yang dipilih.",
    },
  ];
}

const review = (
  n: number,
  productN: number,
  authorName: string,
  rating: Review["rating"],
  comment: string,
  createdAt: string,
  verified = true,
): Review => ({
  id: `rev-${n}`,
  productId: `prod-${productN}`,
  authorName,
  rating,
  comment,
  verified,
  createdAt,
});

export const seedReviews: Review[] = [
  review(1, 1, "Rizky Pratama", 5, "Baterainya awet banget, dipakai kuliah dari pagi sampai sore masih sisa 40%. Tanpa kipas jadi benar-benar senyap.", "2026-11-14T03:10:00.000Z"),
  review(2, 1, "Dewi Lestari", 4, "Ringan dan layarnya tajam. Port cuma dua jadi saya tambah hub, selebihnya puas.", "2026-12-02T08:45:00.000Z"),
  review(3, 1, "Andi Wijaya", 5, "Pengiriman ke Makassar 3 hari, packing peti kayu rapi. Unit segel dan garansi langsung aktif.", "2026-12-19T05:20:00.000Z"),
  review(4, 2, "Sinta Maharani", 5, "Render video 4K di DaVinci jauh lebih cepat dari laptop lama saya. Layar XDR-nya enak untuk grading.", "2026-12-08T09:00:00.000Z"),
  review(5, 2, "Bayu Nugroho", 5, "Speaker dan layarnya juara. Dipakai coding plus Docker seharian tetap dingin.", "2026-12-21T12:30:00.000Z"),
  review(6, 3, "Fajar Ramadhan", 5, "Laptop gaming 14 inci paling enak dibawa. Valorant stabil di atas 200 fps, layar OLED-nya cakep.", "2026-11-20T14:05:00.000Z"),
  review(7, 3, "Putri Anggraini", 4, "Performa mantap, hanya kipas agak terdengar di mode Turbo. Mode Silent cukup untuk kerja.", "2026-12-11T04:40:00.000Z"),
  review(8, 4, "Hendra Gunawan", 5, "OLED 120Hz di harga segini susah dilawan. Beratnya cuma 1,2 kg, baterai tembus 10 jam.", "2026-11-25T06:15:00.000Z"),
  review(9, 4, "Maya Sari", 4, "Keyboard nyaman dan webcam jernih buat meeting. Bodi agak gampang berbekas jari.", "2026-12-15T10:10:00.000Z"),
  review(10, 4, "Yoga Saputra", 5, "Admin FLAPTOP bantu pilih varian lewat konsultasi gratis. Barang sesuai dan cepat sampai.", "2026-12-24T07:55:00.000Z"),
  review(11, 5, "Dimas Aditya", 5, "RTX 4070 dengan layar 240Hz, Cyberpunk rata kanan masih lancar. Pendinginannya serius.", "2026-12-05T13:20:00.000Z"),
  review(12, 5, "Rina Kusuma", 4, "Kencang sekali tapi berat dan adaptornya besar. Cocok jadi pengganti desktop.", "2026-12-22T02:35:00.000Z"),
  review(13, 6, "Agus Santoso", 5, "Keyboard ThinkPad memang tidak ada lawan. Ringan sekali untuk dibawa dinas luar kota.", "2026-11-18T01:50:00.000Z"),
  review(14, 6, "Larasati Putri", 4, "Mahal, tapi kualitas rakitan dan keamanannya sepadan. Baterai cukup untuk satu hari kerja.", "2026-12-13T11:25:00.000Z"),
  review(15, 7, "Ilham Maulana", 4, "Untuk tugas kuliah dan Zoom sangat cukup. Layar OLED-nya bonus di harga 9 jutaan.", "2026-11-28T08:00:00.000Z"),
  review(16, 7, "Nabila Azzahra", 5, "Ringan, baterai awet, dan ada slot SSD kedua. Paling worth it buat mahasiswa.", "2026-12-17T15:45:00.000Z"),
  review(17, 8, "Kevin Hartono", 5, "Mode tablet dan stylus-nya berguna untuk presentasi desain. Tampilannya mewah.", "2026-12-09T05:05:00.000Z"),
  review(18, 8, "Citra Wulandari", 4, "Layar OLED 2.8K tajam, engsel kokoh. Sedikit hangat saat ekspor foto dalam jumlah banyak.", "2026-12-26T09:30:00.000Z"),
  review(19, 9, "Taufik Hidayat", 5, "Di bawah 1 kg, tas terasa kosong. Ryzen 7-nya responsif untuk kerja kantoran.", "2026-11-22T10:40:00.000Z"),
  review(20, 9, "Anisa Rahma", 4, "Enteng dan cepat, speaker biasa saja. Untuk harga segini sangat oke.", "2026-12-20T03:15:00.000Z"),
  review(21, 10, "Reza Firmansyah", 5, "Tipis tapi bertenaga. Dipakai Blender dan Premiere lancar, baterai 99 Wh juga awet.", "2026-12-12T12:00:00.000Z"),
  review(22, 10, "Gita Permata", 4, "Layar mini LED-nya terang dan akurat. Harga memang premium.", "2026-12-27T06:50:00.000Z"),
  review(23, 11, "Arif Budiman", 4, "Pintu masuk gaming yang pas. RTX 4050 kuat untuk game e-sports di setelan tinggi.", "2026-11-30T14:30:00.000Z"),
  review(24, 11, "Wulan Sari", 4, "Performa bagus untuk harganya, baterai sekitar 3–4 jam saja. Wajar untuk laptop gaming.", "2026-12-18T07:20:00.000Z"),
  review(25, 12, "Dani Setiawan", 5, "OLED 90Hz dan Core Ultra di harga 11 jutaan. Port lengkap, tidak perlu dongle.", "2026-12-10T04:25:00.000Z"),
  review(26, 12, "Sekar Ayu", 4, "Ringan dan layarnya enak dilihat lama. Bodi sedikit lentur di bagian keyboard.", "2026-12-28T13:10:00.000Z"),
];

function buildProduct(p: ProductInput): Product {
  const files = PRODUCT_IMAGE_FILES[p.slug] ?? [];
  const altText = ["tampak depan", "tampak belakang dan port"];
  const images: MediaItem[] = files.map((file, i) => ({
    id: `media-${p.n}-${i + 1}`,
    url: `/seed-assets/products/${file}`,
    alt: `${p.name} ${altText[i] ?? `foto ${i + 1}`}`,
  }));
  const variants: ProductVariant[] = p.variants.map((v, i) => ({
    id: `var-${p.n}-${i + 1}`,
    sku: `${p.skuPrefix}-${v.ram}-${v.storage >= 1024 ? `${v.storage / 1024}T` : v.storage}`,
    label: variantLabel(v.ram, v.storage),
    ramGB: v.ram,
    storageGB: v.storage,
    price: v.price,
    ...(v.originalPrice ? { originalPrice: v.originalPrice } : {}),
    stock: v.stock,
  }));
  const reviews = seedReviews.filter((r) => r.productId === `prod-${p.n}`);
  const rating =
    reviews.length > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
      : 0;
  return {
    id: `prod-${p.n}`,
    slug: p.slug,
    name: p.name,
    brandId: `brand-${p.brand}`,
    categoryId: `cat-${p.category}`,
    tagline: p.tagline,
    description: p.description,
    status: "published",
    isFeatured: p.isFeatured ?? false,
    isNew: p.isNew ?? false,
    images,
    specs: {
      cpu: p.cpu,
      cpuSeries: p.cpuSeries,
      gpu: p.gpu,
      gpuSeries: p.gpuSeries,
      displaySizeInch: p.displaySizeInch,
      displayRes: p.displayRes,
      refreshRateHz: p.refreshRateHz,
      weightKg: p.weightKg,
      batteryWh: p.batteryWh,
      os: p.os,
      ports: p.ports,
    },
    variants,
    basePrice: Math.min(...variants.map((v) => v.price)),
    rating,
    reviewCount: reviews.length,
    faqs: buildFaqs(p),
    meta: {
      title: `${p.name} — ${p.tagline} | FLAPTOP`,
      description: p.description.slice(0, 150),
    },
    createdAt: p.createdAt,
    updatedAt: p.createdAt,
  };
}

const W11 = "Windows 11 Home";
const W11P = "Windows 11 Pro";

export const seedProducts: Product[] = [
  buildProduct({
    n: 1,
    slug: "macbook-air-13-m3",
    name: "MacBook Air 13 M3",
    brand: "apple",
    category: "ultrabook",
    tagline: "Tipis, senyap, tahan seharian",
    description:
      "MacBook Air 13 inci dengan chip M3 menghadirkan performa cepat tanpa kipas dalam bodi aluminium 1,24 kg. Layar Liquid Retina yang terang dan baterai hingga 18 jam menjadikannya teman kerja dan kuliah yang nyaris tidak perlu dicas di siang hari.",
    skuPrefix: "MBA13-M3",
    isFeatured: true,
    createdAt: "2026-09-12T03:00:00.000Z",
    cpu: "Apple M3 (8-core)",
    cpuSeries: "Apple M-Series",
    gpu: "Apple GPU 10-core",
    gpuSeries: "Integrated",
    displaySizeInch: 13.6,
    displayRes: "2560 × 1664 Liquid Retina",
    refreshRateHz: 60,
    weightKg: 1.24,
    batteryWh: 52.6,
    os: "macOS Sequoia",
    ports: ["2× Thunderbolt / USB 4", "MagSafe 3", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM dan SSD menyatu dengan papan utama sehingga tidak bisa di-upgrade. Pilih varian yang sesuai kebutuhan Anda sejak awal.",
    variants: [
      { ram: 8, storage: 512, price: 18_999_000, originalPrice: 20_999_000, stock: 14 },
      { ram: 16, storage: 512, price: 21_999_000, stock: 9 },
      { ram: 16, storage: 1024, price: 25_499_000, stock: 3 },
    ],
  }),
  buildProduct({
    n: 2,
    slug: "macbook-pro-14-m4",
    name: "MacBook Pro 14 M4",
    brand: "apple",
    category: "kreator",
    tagline: "Layar XDR untuk kerja kreatif serius",
    description:
      "MacBook Pro 14 inci dengan chip M4 dibuat untuk editor video, fotografer, dan developer. Layar Liquid Retina XDR 120Hz dengan kecerahan puncak 1.600 nit, enam speaker, serta port HDMI dan pembaca kartu SDXC langsung di bodi.",
    skuPrefix: "MBP14-M4",
    isFeatured: true,
    isNew: true,
    createdAt: "2026-12-10T03:00:00.000Z",
    cpu: "Apple M4 (10-core)",
    cpuSeries: "Apple M-Series",
    gpu: "Apple GPU 10-core",
    gpuSeries: "Integrated",
    displaySizeInch: 14.2,
    displayRes: "3024 × 1964 Liquid Retina XDR",
    refreshRateHz: 120,
    weightKg: 1.55,
    batteryWh: 72.4,
    os: "macOS Sequoia",
    ports: ["3× Thunderbolt 4", "HDMI 2.1", "SDXC", "MagSafe 3", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM dan SSD menyatu dengan papan utama sehingga tidak bisa di-upgrade. Untuk editing video 4K kami sarankan varian 32GB.",
    variants: [
      { ram: 16, storage: 512, price: 27_999_000, stock: 11 },
      { ram: 16, storage: 1024, price: 31_499_000, stock: 6 },
      { ram: 32, storage: 1024, price: 37_999_000, stock: 4 },
    ],
  }),
  buildProduct({
    n: 3,
    slug: "rog-zephyrus-g14",
    name: "ASUS ROG Zephyrus G14",
    brand: "asus",
    category: "gaming",
    tagline: "Gaming kencang dalam bodi 1,5 kg",
    description:
      "ROG Zephyrus G14 memadukan Ryzen 9 dan GeForce RTX 4060 dalam bodi aluminium CNC setipis 1,59 cm. Layar ROG Nebula OLED 3K 120Hz memberi warna pekat untuk bermain maupun mengedit, sementara bobot 1,5 kg membuatnya tetap ringkas dibawa.",
    skuPrefix: "ROG-G14",
    isFeatured: true,
    createdAt: "2026-10-05T03:00:00.000Z",
    cpu: "AMD Ryzen 9 8945HS",
    cpuSeries: "AMD Ryzen",
    gpu: "NVIDIA GeForce RTX 4060 8GB",
    gpuSeries: "RTX 4060",
    displaySizeInch: 14,
    displayRes: "2880 × 1800 OLED",
    refreshRateHz: 120,
    weightKg: 1.5,
    batteryWh: 73,
    os: W11,
    ports: ["USB 4 Type-C", "USB-C 3.2 Gen 2", "2× USB-A 3.2", "HDMI 2.1", "microSD", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM tersolder di papan utama. Tersedia satu slot M.2 2280 sehingga SSD bisa diganti hingga 2TB tanpa menghanguskan garansi bila dikerjakan di servis resmi.",
    variants: [
      { ram: 16, storage: 1024, price: 28_999_000, originalPrice: 31_999_000, stock: 7 },
      { ram: 32, storage: 1024, price: 32_499_000, stock: 2 },
    ],
  }),
  buildProduct({
    n: 4,
    slug: "zenbook-14-oled",
    name: "ASUS Zenbook 14 OLED",
    brand: "asus",
    category: "ultrabook",
    tagline: "OLED 120Hz, 1,2 kg, baterai 75 Wh",
    description:
      "Zenbook 14 OLED membawa Intel Core Ultra 7 dan grafis Intel Arc ke dalam bodi logam 1,2 kg. Layar Lumina OLED 3K 120Hz bersertifikasi Pantone dan baterai 75 Wh sanggup menemani lebih dari 12 jam kerja ringan.",
    skuPrefix: "ZB14-OLED",
    isFeatured: true,
    createdAt: "2026-10-20T03:00:00.000Z",
    cpu: "Intel Core Ultra 7 155H",
    cpuSeries: "Intel Core Ultra",
    gpu: "Intel Arc Graphics",
    gpuSeries: "Integrated",
    displaySizeInch: 14,
    displayRes: "2880 × 1800 OLED",
    refreshRateHz: 120,
    weightKg: 1.2,
    batteryWh: 75,
    os: W11,
    ports: ["2× Thunderbolt 4", "USB-A 3.2", "HDMI 2.1", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM tersolder di papan utama. SSD memakai slot M.2 2280 dan bisa diganti hingga 2TB.",
    variants: [
      { ram: 16, storage: 512, price: 15_999_000, stock: 18 },
      { ram: 16, storage: 1024, price: 17_499_000, originalPrice: 18_999_000, stock: 10 },
      { ram: 32, storage: 1024, price: 19_999_000, stock: 5 },
    ],
  }),
  buildProduct({
    n: 5,
    slug: "legion-pro-5i",
    name: "Lenovo Legion Pro 5i",
    brand: "lenovo",
    category: "gaming",
    tagline: "RTX 4070 dan layar 240Hz untuk kompetitif",
    description:
      "Legion Pro 5i mengandalkan Intel Core i9 generasi ke-14 dan GeForce RTX 4070 dengan daya grafis penuh 140 W. Layar 16 inci WQXGA 240Hz, pendingin Legion ColdFront, dan keyboard TrueStrike membuatnya siap menggantikan PC desktop.",
    skuPrefix: "LGN-P5I",
    isNew: true,
    createdAt: "2026-12-03T03:00:00.000Z",
    cpu: "Intel Core i9-14900HX",
    cpuSeries: "Intel Core i7/i9",
    gpu: "NVIDIA GeForce RTX 4070 8GB",
    gpuSeries: "RTX 4070",
    displaySizeInch: 16,
    displayRes: "2560 × 1600 IPS",
    refreshRateHz: 240,
    weightKg: 2.5,
    batteryWh: 80,
    os: W11,
    ports: ["USB-C 3.2 (DP 1.4)", "USB-C 3.2 (PD 140 W)", "4× USB-A 3.2", "HDMI 2.1", "RJ45", "Jack audio 3,5 mm"],
    upgradeNote:
      "Sangat mudah di-upgrade: dua slot SO-DIMM DDR5 (maks. 64GB) dan dua slot M.2 2280 untuk SSD.",
    variants: [
      { ram: 16, storage: 1024, price: 29_999_000, stock: 8 },
      { ram: 32, storage: 1024, price: 32_999_000, stock: 5 },
      { ram: 32, storage: 2048, price: 35_499_000, stock: 0 },
    ],
  }),
  buildProduct({
    n: 6,
    slug: "thinkpad-x1-carbon-gen-12",
    name: "Lenovo ThinkPad X1 Carbon Gen 12",
    brand: "lenovo",
    category: "bisnis",
    tagline: "Andalan eksekutif, hanya 1,09 kg",
    description:
      "ThinkPad X1 Carbon Gen 12 adalah laptop bisnis serat karbon berbobot 1,09 kg dengan Intel Core Ultra 7 vPro. Keyboard legendaris ThinkPad, pembaca sidik jari, penutup kamera fisik, dan uji ketahanan MIL-STD 810H menjadikannya pilihan aman untuk kerja mobile.",
    skuPrefix: "X1C-G12",
    isFeatured: false,
    createdAt: "2026-08-22T03:00:00.000Z",
    cpu: "Intel Core Ultra 7 155U",
    cpuSeries: "Intel Core Ultra",
    gpu: "Intel Graphics",
    gpuSeries: "Integrated",
    displaySizeInch: 14,
    displayRes: "1920 × 1200 IPS",
    refreshRateHz: 60,
    weightKg: 1.09,
    batteryWh: 57,
    os: W11P,
    ports: ["2× Thunderbolt 4", "2× USB-A 3.2", "HDMI 2.1", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM tersolder di papan utama. SSD M.2 2280 bisa diganti di pusat servis resmi Lenovo.",
    variants: [
      { ram: 16, storage: 512, price: 31_999_000, stock: 6 },
      { ram: 32, storage: 1024, price: 38_499_000, stock: 3 },
    ],
  }),
  buildProduct({
    n: 7,
    slug: "ideapad-slim-5",
    name: "Lenovo IdeaPad Slim 5",
    brand: "lenovo",
    category: "mahasiswa",
    tagline: "OLED untuk kuliah di bawah 10 juta",
    description:
      "IdeaPad Slim 5 menawarkan Ryzen 5 seri 8000, layar OLED 14 inci, dan bodi logam 1,46 kg dengan harga ramah mahasiswa. Cukup bertenaga untuk tugas, presentasi, dan desain ringan, lengkap dengan Office Home & Student bawaan.",
    skuPrefix: "IPS5-14",
    createdAt: "2026-09-28T03:00:00.000Z",
    cpu: "AMD Ryzen 5 8645HS",
    cpuSeries: "AMD Ryzen",
    gpu: "AMD Radeon 760M",
    gpuSeries: "Integrated",
    displaySizeInch: 14,
    displayRes: "1920 × 1200 OLED",
    refreshRateHz: 60,
    weightKg: 1.46,
    batteryWh: 57,
    os: W11,
    ports: ["2× USB-C 3.2 (PD & DP)", "2× USB-A 3.2", "HDMI 1.4", "microSD", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM tersolder di papan utama. Tersedia slot M.2 kedua (2242) sehingga penyimpanan mudah ditambah.",
    variants: [
      { ram: 8, storage: 512, price: 9_499_000, originalPrice: 10_499_000, stock: 22 },
      { ram: 16, storage: 512, price: 10_999_000, stock: 15 },
    ],
  }),
  buildProduct({
    n: 8,
    slug: "spectre-x360-14",
    name: "HP Spectre x360 14",
    brand: "hp",
    category: "ultrabook",
    tagline: "Laptop 2-in-1 dengan OLED 2.8K",
    description:
      "HP Spectre x360 14 adalah laptop konvertibel dengan engsel 360° dan stylus bawaan. Layar sentuh OLED 2.8K 120Hz, kamera 9 MP, serta bodi aluminium daur ulang bersudut potong permata memberi kesan premium di ruang rapat maupun kafe.",
    skuPrefix: "SPX360-14",
    isNew: true,
    createdAt: "2026-11-26T03:00:00.000Z",
    cpu: "Intel Core Ultra 7 155H",
    cpuSeries: "Intel Core Ultra",
    gpu: "Intel Arc Graphics",
    gpuSeries: "Integrated",
    displaySizeInch: 14,
    displayRes: "2880 × 1800 OLED sentuh",
    refreshRateHz: 120,
    weightKg: 1.44,
    batteryWh: 68,
    os: W11,
    ports: ["2× Thunderbolt 4", "USB-A 3.2", "Jack audio 3,5 mm"],
    upgradeNote:
      "RAM tersolder di papan utama. SSD M.2 2280 bisa diganti di pusat servis resmi HP.",
    variants: [
      { ram: 16, storage: 1024, price: 26_999_000, stock: 7 },
      { ram: 32, storage: 2048, price: 32_999_000, stock: 2 },
    ],
  }),
  buildProduct({
    n: 9,
    slug: "pavilion-aero-13",
    name: "HP Pavilion Aero 13",
    brand: "hp",
    category: "mahasiswa",
    tagline: "Di bawah 1 kg, siap dibawa ke mana saja",
    description:
      "HP Pavilion Aero 13 berbobot hanya 0,99 kg berkat rangka magnesium-aluminium. Ryzen 7 seri 8000 dan layar 13,3 inci 16:10 anti-silau membuatnya nyaman dipakai berpindah kelas, perpustakaan, atau kereta.",
    skuPrefix: "PAV-AERO13",
    createdAt: "2026-10-12T03:00:00.000Z",
    cpu: "AMD Ryzen 7 8840U",
    cpuSeries: "AMD Ryzen",
    gpu: "AMD Radeon 780M",
    gpuSeries: "Integrated",
    displaySizeInch: 13.3,
    displayRes: "1920 × 1200 IPS",
    refreshRateHz: 60,
    weightKg: 0.99,
    batteryWh: 43,
    os: W11,
    ports: ["2× USB-C 3.2 (PD & DP)", "2× USB-A 3.2", "HDMI 2.1", "Jack audio 3,5 mm"],
    upgradeNote: "RAM tersolder di papan utama. SSD M.2 2280 bisa diganti hingga 1TB.",
    variants: [
      { ram: 16, storage: 512, price: 12_499_000, stock: 12 },
      { ram: 16, storage: 1024, price: 13_699_000, stock: 4 },
    ],
  }),
  buildProduct({
    n: 10,
    slug: "msi-stealth-16-ai-studio",
    name: "MSI Stealth 16 AI Studio",
    brand: "msi",
    category: "kreator",
    tagline: "Tipis 1,99 kg dengan RTX 4070",
    description:
      "MSI Stealth 16 AI Studio menggabungkan Intel Core Ultra 9 dan GeForce RTX 4070 dalam bodi paduan magnesium setebal 1,99 cm. Layar 16 inci UHD+ mini LED 120Hz yang mencakup 100% DCI-P3 cocok untuk grading warna, 3D, dan gaming selepas kerja.",
    skuPrefix: "MSI-ST16",
    isNew: true,
    createdAt: "2026-12-14T03:00:00.000Z",
    cpu: "Intel Core Ultra 9 185H",
    cpuSeries: "Intel Core Ultra",
    gpu: "NVIDIA GeForce RTX 4070 8GB",
    gpuSeries: "RTX 4070",
    displaySizeInch: 16,
    displayRes: "3840 × 2400 mini LED",
    refreshRateHz: 120,
    weightKg: 1.99,
    batteryWh: 99.9,
    os: W11P,
    ports: ["Thunderbolt 4", "USB-C 3.2 (DP)", "USB-A 3.2", "HDMI 2.1", "microSD", "RJ45", "Jack audio 3,5 mm"],
    upgradeNote:
      "Dua slot SO-DIMM DDR5 (maks. 96GB) dan dua slot M.2 2280 sehingga RAM dan SSD bisa ditambah kapan saja.",
    variants: [
      { ram: 32, storage: 1024, price: 36_999_000, originalPrice: 39_999_000, stock: 4 },
      { ram: 32, storage: 2048, price: 39_999_000, stock: 2 },
    ],
  }),
  buildProduct({
    n: 11,
    slug: "msi-katana-15",
    name: "MSI Katana 15",
    brand: "msi",
    category: "gaming",
    tagline: "Gerbang gaming RTX yang terjangkau",
    description:
      "MSI Katana 15 membawa Intel Core i7 dan GeForce RTX 4050 dengan layar 15,6 inci 144Hz. Pendingin Cooler Boost 5 dan keyboard RGB 4-zona memberi pengalaman gaming lengkap tanpa menguras tabungan.",
    skuPrefix: "MSI-KTN15",
    createdAt: "2026-09-05T03:00:00.000Z",
    cpu: "Intel Core i7-13620H",
    cpuSeries: "Intel Core i7/i9",
    gpu: "NVIDIA GeForce RTX 4050 6GB",
    gpuSeries: "RTX 4050",
    displaySizeInch: 15.6,
    displayRes: "1920 × 1080 IPS",
    refreshRateHz: 144,
    weightKg: 2.25,
    batteryWh: 53.5,
    os: W11,
    ports: ["USB-C 3.2 (DP)", "2× USB-A 3.2", "USB-A 2.0", "HDMI 2.1", "RJ45", "Jack audio 3,5 mm"],
    upgradeNote:
      "Dua slot SO-DIMM DDR5 (maks. 64GB) dan satu slot M.2 2280. Upgrade RAM ke 32GB sangat mudah.",
    variants: [
      { ram: 16, storage: 512, price: 14_999_000, originalPrice: 16_499_000, stock: 16 },
      { ram: 16, storage: 1024, price: 15_999_000, stock: 9 },
    ],
  }),
  buildProduct({
    n: 12,
    slug: "acer-swift-go-14",
    name: "Acer Swift Go 14",
    brand: "acer",
    category: "bisnis",
    tagline: "OLED 90Hz dengan port lengkap",
    description:
      "Acer Swift Go 14 menghadirkan Intel Core Ultra 5, layar OLED 2.8K 90Hz, dan bodi aluminium 1,32 kg. Port Thunderbolt 4, HDMI, USB-A, dan microSD tersedia langsung sehingga presentasi dan transfer data tidak butuh dongle.",
    skuPrefix: "SWG-14",
    isNew: true,
    createdAt: "2026-11-18T03:00:00.000Z",
    cpu: "Intel Core Ultra 5 125H",
    cpuSeries: "Intel Core Ultra",
    gpu: "Intel Arc Graphics",
    gpuSeries: "Integrated",
    displaySizeInch: 14,
    displayRes: "2880 × 1800 OLED",
    refreshRateHz: 90,
    weightKg: 1.32,
    batteryWh: 65,
    os: W11,
    ports: ["2× Thunderbolt 4", "2× USB-A 3.2", "HDMI 2.1", "microSD", "Jack audio 3,5 mm"],
    upgradeNote: "RAM tersolder di papan utama. SSD M.2 2280 bisa diganti hingga 2TB.",
    variants: [
      { ram: 16, storage: 512, price: 11_999_000, stock: 13 },
      { ram: 16, storage: 1024, price: 12_999_000, stock: 5 },
    ],
  }),
];

export const seedCoupons: Coupon[] = [
  {
    id: "coupon-hemat500",
    code: "HEMAT500",
    type: "nominal",
    value: 500_000,
    minSpend: 10_000_000,
    isActive: true,
    description: "Potongan langsung Rp 500.000 untuk belanja minimal Rp 10.000.000.",
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  },
  {
    id: "coupon-core10",
    code: "CORE10",
    type: "percent",
    value: 10,
    minSpend: 15_000_000,
    maxDiscount: 2_500_000,
    isActive: true,
    description: "Diskon 10% hingga Rp 2.500.000 untuk belanja minimal Rp 15.000.000.",
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
  },
];

function orderItem(productN: number, variantIndex: number, quantity: number): OrderItem {
  const product = seedProducts[productN - 1];
  const variant = product?.variants[variantIndex];
  if (!product || !variant) throw new Error(`Seed order item tidak valid: ${productN}`);
  return {
    productId: product.id,
    productSlug: product.slug,
    productName: product.name,
    variantId: variant.id,
    variantLabel: variant.label,
    sku: variant.sku,
    unitPrice: variant.price,
    quantity,
    imageUrl: product.images[0]?.url ?? "",
  };
}

function order(
  n: number,
  status: Order["status"],
  createdAt: string,
  customer: Order["customer"],
  shipping: Order["shipping"],
  paymentMethod: string,
  items: OrderItem[],
  coupon?: { code: string; discount: number },
): Order {
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discount = coupon?.discount ?? 0;
  return {
    id: `order-${n}`,
    orderCode: `CL-2026-${n}`,
    status,
    customer,
    shipping,
    paymentMethod,
    items,
    ...(coupon ? { couponCode: coupon.code } : {}),
    subtotal,
    discount,
    total: subtotal - discount + shipping.cost,
    createdAt,
    updatedAt: createdAt,
  };
}

export const seedOrders: Order[] = [
  order(
    1001,
    "completed",
    "2026-12-19T04:12:00.000Z",
    {
      name: "Rizky Pratama",
      phone: "0812-3456-7801",
      email: "rizky.pratama@email.co.id",
      address: "Jl. Kemang Raya No. 24, Mampang Prapatan",
      city: "Jakarta Selatan",
    },
    { courier: "JNE", service: "YES · 1 hari", cost: 0, trackingNumber: "JNE0127745512026" },
    "Transfer Bank BCA",
    [orderItem(1, 1, 1)],
    { code: "HEMAT500", discount: 500_000 },
  ),
  order(
    1002,
    "shipped",
    "2026-12-24T09:40:00.000Z",
    {
      name: "Dimas Aditya",
      phone: "0857-2201-4490",
      email: "dimas.aditya@email.co.id",
      address: "Jl. Ir. H. Juanda No. 118, Coblong",
      city: "Bandung",
      notes: "Mohon dikirim pada jam kerja.",
    },
    { courier: "SiCepat", service: "BEST · 1–2 hari", cost: 0, trackingNumber: "SCP004418829017" },
    "Kartu Kredit / Debit",
    [orderItem(5, 1, 1)],
    { code: "CORE10", discount: 2_500_000 },
  ),
  order(
    1003,
    "processing",
    "2026-12-28T06:25:00.000Z",
    {
      name: "Nabila Azzahra",
      phone: "0821-9087-3312",
      email: "nabila.azzahra@email.co.id",
      address: "Jl. Kaliurang KM 5,6 No. 9, Depok",
      city: "Sleman, Yogyakarta",
    },
    { courier: "J&T Express", service: "EZ · 2–3 hari", cost: 48_000 },
    "QRIS",
    [orderItem(7, 1, 1)],
  ),
  order(
    1004,
    "pending",
    "2026-12-30T13:05:00.000Z",
    {
      name: "Kevin Hartono",
      phone: "0813-5560-7724",
      email: "kevin.hartono@email.co.id",
      address: "Jl. Raya Darmo Permai III No. 41, Dukuh Pakis",
      city: "Surabaya",
    },
    { courier: "JNE", service: "YES · 1 hari", cost: 0 },
    "Transfer Bank Mandiri",
    [orderItem(4, 1, 1), orderItem(9, 0, 1)],
  ),
];

export const seedSiteSettings: SiteSettings = {
  brandName: "FLAPTOP",
  siteTitle: "FLAPTOP — Toko Laptop Pilihan",
  tagline: "Toko laptop terkurasi dengan spesifikasi jujur dan garansi resmi.",
  metaDescription:
    "FLAPTOP menjual laptop gaming, ultrabook, kreator, bisnis, dan mahasiswa dengan garansi resmi 2 tahun dan konsultasi spesifikasi gratis.",
  whatsappNumber: "6281234567890",
  whatsappMessage:
    "Halo Admin FLAPTOP, saya ingin konsultasi pilihan laptop yang sesuai kebutuhan saya.",
  businessEmail: "admin@flaptop.store",
  storeAddress: "Jakarta Selatan, Indonesia",
  operatingHours: "Senin – Sabtu, 09.00 – 20.00 WIB",
  socialInstagram: "https://instagram.com/flaptop.store",
  socialTiktok: "https://tiktok.com/@flaptop.store",
  socialTokopedia: "https://tokopedia.com/flaptopstore",
  socialShopee: "https://shopee.co.id/flaptopstore",
  announcementText: "Gratis ongkir se-Indonesia untuk belanja di atas Rp 15.000.000",
  announcementActive: true,
  promoStrip: "Pakai kode CORE10 untuk diskon 10% atau HEMAT500 untuk potongan Rp 500.000",
  heroBadge: "Rilis Baru",
  heroHeadline: "Laptop yang tepat, tanpa tebak-tebakan.",
  heroSubheadline:
    "Koleksi terkurasi dari enam merek terbaik, lengkap dengan spesifikasi jujur, garansi resmi 2 tahun, dan konsultasi gratis sebelum membeli.",
  heroCtaLabel: "Lihat Katalog",
  heroProductId: "prod-2",
  trustItems: [
    {
      id: "trust-1",
      title: "Garansi Resmi 2 Tahun",
      description: "Semua unit bergaransi distributor Indonesia dan bisa diklaim di servis resmi.",
    },
    {
      id: "trust-2",
      title: "Asuransi Pengiriman Penuh",
      description: "Dikemas peti kayu dan diasuransikan 100% sampai ke tangan Anda.",
    },
    {
      id: "trust-3",
      title: "Konsultasi Spek Gratis",
      description: "Tim kami membantu memilih varian yang pas dengan kebutuhan dan budget.",
    },
  ],
  footerDescription:
    "Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis sebelum membeli.",
  footerCopyright: "© 2026 FLAPTOP. Toko laptop terkurasi dengan garansi resmi.",
  storeFaqs: [
    {
      id: "store-faq-1",
      question: "Apakah semua laptop di FLAPTOP bergaransi resmi Indonesia?",
      answer:
        "Ya. Seluruh unit yang kami jual bergaransi resmi 2 tahun dari distributor resmi Indonesia dan dapat diklaim di service center resmi merek terkait.",
    },
    {
      id: "store-faq-2",
      question: "Apakah pengiriman ke luar kota aman dan diasuransikan?",
      answer:
        "Setiap pesanan dikemas menggunakan bubble wrap tebal + peti kayu dan diasuransikan 100% hingga paket diterima dengan baik.",
    },
    {
      id: "store-faq-3",
      question: "Bisakah saya berkonsultasi sebelum memilih spesifikasi laptop?",
      answer:
        "Tentu. Anda dapat menggunakan fitur Panduan Pilih Laptop atau menghubungi Admin FLAPTOP melalui WhatsApp untuk rekomendasi sesuai kebutuhan dan anggaran.",
    },
  ],
  updatedAt: SEEDED_AT,
};

export type CmsData = Omit<CmsExportPayload, "schemaVersion" | "exportedAt">;

export function createSeedData(): CmsData {
  return structuredClone({
    brands: seedBrands,
    categories: seedCategories,
    products: seedProducts,
    reviews: seedReviews,
    coupons: seedCoupons,
    orders: seedOrders,
    siteSettings: seedSiteSettings,
  });
}

export const seedPayload: CmsExportPayload = {
  schemaVersion: SCHEMA_VERSION,
  exportedAt: SEEDED_AT,
  ...createSeedData(),
};
