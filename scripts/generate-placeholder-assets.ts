import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { seedBrands, seedCategories, seedProducts } from "@/data/seed-data";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dirname, "..");

interface ManifestEntry {
  slug: string;
  index: number;
  filename: string;
  expectedSize: number;
}

const WIDTH = 1200;
const HEIGHT = 900; // Rasio ketat 4:3

function escapeXml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Aksen halus studio gelap per kategori (tetap monokrom-elegan, bukan warna mencolok). */
function studioGlow(categorySlug: string): { glow1: string; glow2: string; screenTop: string; screenBottom: string } {
  switch (categorySlug) {
    case "gaming":
      return { glow1: "#27272A", glow2: "#18181B", screenTop: "#1E1E24", screenBottom: "#0E0E12" };
    case "kreator":
      return { glow1: "#26262C", glow2: "#141418", screenTop: "#202028", screenBottom: "#0D0D11" };
    case "bisnis":
      return { glow1: "#232328", glow2: "#121216", screenTop: "#1A1A20", screenBottom: "#0B0B0E" };
    case "mahasiswa":
      return { glow1: "#25252B", glow2: "#141417", screenTop: "#1C1C23", screenBottom: "#0C0C10" };
    default:
      return { glow1: "#24242A", glow2: "#121215", screenTop: "#1D1D24", screenBottom: "#0C0C0F" };
  }
}

function buildFrontViewSvg(params: {
  brand: string;
  name: string;
  category: string;
  categorySlug: string;
  cpu: string;
  gpu: string;
  display: string;
  weight: string;
  battery: string;
}): string {
  const palette = studioGlow(params.categorySlug);
  const b = escapeXml(params.brand.toUpperCase());
  const n = escapeXml(params.name);
  const c = escapeXml(params.category);
  const cpu = escapeXml(params.cpu);
  const gpu = escapeXml(params.gpu);
  const disp = escapeXml(params.display);
  const meta = escapeXml(`${params.weight}  ·  ${params.battery}`);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="bgGlow" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="${palette.glow1}" />
      <stop offset="55%" stop-color="${palette.glow2}" />
      <stop offset="100%" stop-color="#09090B" />
    </radialGradient>
    <linearGradient id="screenGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.screenTop}" />
      <stop offset="100%" stop-color="${palette.screenBottom}" />
    </linearGradient>
    <linearGradient id="chassisGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#3F3F46" />
      <stop offset="50%" stop-color="#27272A" />
      <stop offset="100%" stop-color="#18181B" />
    </linearGradient>
    <linearGradient id="rimLight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3F3F46" stop-opacity="0.2" />
      <stop offset="50%" stop-color="#D4D4D8" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#3F3F46" stop-opacity="0.2" />
    </linearGradient>
    <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.72" />
      <stop offset="100%" stop-color="#000000" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Studio background -->
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bgGlow)" />

  <!-- Subtle architectural hairline frame -->
  <rect x="40" y="40" width="1120" height="820" rx="28" fill="none" stroke="#23232A" stroke-width="1.5" />

  <!-- Header label -->
  <text x="80" y="96" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="3">CORELAB STUDIO  ·  ${b}</text>
  <rect x="976" y="72" width="144" height="32" rx="16" fill="#18181C" stroke="#2E2E36" stroke-width="1" />
  <text x="1048" y="93" text-anchor="middle" fill="#D4D4D8" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="500">${c}</text>

  <!-- Ground shadow -->
  <ellipse cx="600" cy="690" rx="410" ry="38" fill="url(#floorShadow)" />

  <!-- Laptop Lid / Bezel -->
  <rect x="230" y="168" width="740" height="462" rx="22" fill="#18181B" stroke="#3F3F46" stroke-width="2" />
  <line x1="252" y1="169" x2="948" y2="169" stroke="url(#rimLight)" stroke-width="2" />

  <!-- Laptop Screen -->
  <rect x="248" y="186" width="704" height="426" rx="12" fill="url(#screenGrad)" stroke="#27272A" stroke-width="1" />

  <!-- Webcam dot -->
  <circle cx="600" cy="177" r="3" fill="#52525B" />

  <!-- Minimalist wallpaper waves inside screen -->
  <path d="M 248 510 Q 430 430 600 480 T 952 440 L 952 612 L 248 612 Z" fill="#FFFFFF" fill-opacity="0.025" />
  <path d="M 248 555 Q 480 490 710 535 T 952 505 L 952 612 L 248 612 Z" fill="#FFFFFF" fill-opacity="0.03" />

  <!-- Center Spec Display on Screen -->
  <text x="600" y="330" text-anchor="middle" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="15" font-weight="600" letter-spacing="4">${b}</text>
  <text x="600" y="384" text-anchor="middle" fill="#F4F4F5" font-family="Segoe UI, Arial, sans-serif" font-size="40" font-weight="700">${n}</text>
  <line x1="520" y1="412" x2="680" y2="412" stroke="#3F3F46" stroke-width="1.5" />
  <text x="600" y="452" text-anchor="middle" fill="#D4D4D8" font-family="Segoe UI, Arial, sans-serif" font-size="18" font-weight="500">${cpu}</text>
  <text x="600" y="484" text-anchor="middle" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="16">${gpu}</text>
  <text x="600" y="544" text-anchor="middle" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14">${disp}</text>

  <!-- Laptop Deck / Base -->
  <path d="M 150 634 L 1050 634 L 1072 666 Q 1074 676 1060 676 L 140 676 Q 126 676 128 666 Z" fill="url(#chassisGrad)" stroke="#3F3F46" stroke-width="1.5" />
  <rect x="530" y="636" width="140" height="7" rx="3.5" fill="#18181B" />
  <line x1="156" y1="676" x2="1044" y2="676" stroke="#52525B" stroke-width="1" stroke-opacity="0.5" />

  <!-- Footer spec caption -->
  <text x="80" y="814" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14">Tampak Depan  ·  4:3 Studio Preview</text>
  <text x="1120" y="814" text-anchor="end" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="14">${meta}</text>
</svg>`;
}

function buildRearPortViewSvg(params: {
  brand: string;
  name: string;
  categorySlug: string;
  ports: string[];
  os: string;
  weight: string;
  battery: string;
}): string {
  const palette = studioGlow(params.categorySlug);
  const b = escapeXml(params.brand.toUpperCase());
  const n = escapeXml(params.name);
  const os = escapeXml(params.os);
  const portLines = params.ports.slice(0, 6).map((p) => escapeXml(p));

  const portPills = portLines
    .map((label, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 220 + col * 390;
      const y = 528 + row * 56;
      return `
  <rect x="${x}" y="${y}" width="370" height="42" rx="10" fill="#141418" stroke="#27272A" stroke-width="1" />
  <circle cx="${x + 22}" cy="${y + 21}" r="4" fill="#71717A" />
  <text x="${x + 38}" y="${y + 26}" fill="#E4E4E7" font-family="Segoe UI, Arial, sans-serif" font-size="15">${label}</text>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <radialGradient id="bgGlow2" cx="50%" cy="35%" r="65%">
      <stop offset="0%" stop-color="${palette.glow1}" />
      <stop offset="60%" stop-color="${palette.glow2}" />
      <stop offset="100%" stop-color="#09090B" />
    </radialGradient>
    <linearGradient id="aluminum" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#27272A" />
      <stop offset="50%" stop-color="#1A1A1F" />
      <stop offset="100%" stop-color="#111114" />
    </linearGradient>
    <linearGradient id="edge" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#27272A" />
      <stop offset="50%" stop-color="#52525B" />
      <stop offset="100%" stop-color="#27272A" />
    </linearGradient>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bgGlow2)" />
  <rect x="40" y="40" width="1120" height="820" rx="28" fill="none" stroke="#23232A" stroke-width="1.5" />

  <text x="80" y="96" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="600" letter-spacing="3">CORELAB STUDIO  ·  CHASSIS &amp; PORT</text>
  <text x="1120" y="96" text-anchor="end" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14">${os}</text>

  <!-- Sleek side/rear chassis silhouette -->
  <rect x="190" y="168" width="820" height="236" rx="24" fill="url(#aluminum)" stroke="#3F3F46" stroke-width="2" />
  <text x="600" y="255" text-anchor="middle" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14" font-weight="600" letter-spacing="4">${b}</text>
  <text x="600" y="302" text-anchor="middle" fill="#F4F4F5" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700">${n}</text>
  <text x="600" y="344" text-anchor="middle" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-size="16">${escapeXml(params.weight)}  ·  Baterai ${escapeXml(params.battery)}</text>

  <!-- Side I/O rail graphic -->
  <rect x="220" y="438" width="760" height="34" rx="17" fill="#18181B" stroke="url(#edge)" stroke-width="1.5" />
  <!-- Stylized ports along the side edge -->
  <rect x="280" y="450" width="38" height="10" rx="5" fill="#09090B" stroke="#52525B" stroke-width="1" />
  <rect x="336" y="450" width="38" height="10" rx="5" fill="#09090B" stroke="#52525B" stroke-width="1" />
  <rect x="404" y="447" width="54" height="16" rx="3" fill="#09090B" stroke="#52525B" stroke-width="1" />
  <rect x="482" y="448" width="46" height="14" rx="3" fill="#09090B" stroke="#52525B" stroke-width="1" />
  <circle cx="564" cy="455" r="6" fill="#09090B" stroke="#52525B" stroke-width="1" />
  <rect x="816" y="451" width="96" height="8" rx="4" fill="#27272A" />

  <text x="220" y="510" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="600" letter-spacing="2">KONEKTIVITAS &amp; PORT</text>
  ${portPills}

  <text x="80" y="814" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14">Tampak Belakang &amp; Port  ·  4:3 Studio Preview</text>
  <text x="1120" y="814" text-anchor="end" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-size="14">Garansi Resmi 2 Tahun</text>
</svg>`;
}

async function main() {
  const force = process.argv.includes("--force");
  const manifestPath = path.join(rootDir, "seed-assets", "manifest.json");
  const outDir = path.join(rootDir, "seed-assets", "products");
  await fs.mkdir(outDir, { recursive: true });

  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8")) as ManifestEntry[];
  const brandById = new Map(seedBrands.map((b) => [b.id, b]));
  const categoryById = new Map(seedCategories.map((c) => [c.id, c]));
  const productBySlug = new Map(seedProducts.map((p) => [p.slug, p]));

  let created = 0;
  let skipped = 0;

  for (const entry of manifest) {
    const outPath = path.join(outDir, entry.filename);
    if (!force) {
      try {
        const stat = await fs.stat(outPath);
        if (stat.size > 4096) {
          skipped++;
          console.log(`[SKIP] ${entry.filename} (${stat.size} bytes)`);
          continue;
        }
      } catch {
        // Belum ada, buat file baru
      }
    }

    const product = productBySlug.get(entry.slug);
    if (!product) {
      throw new Error(`Produk untuk slug "${entry.slug}" tidak ditemukan di seed-data.ts`);
    }
    const brand = brandById.get(product.brandId)?.name ?? "CoreLab";
    const category = categoryById.get(product.categoryId);
    const weight = `${product.specs.weightKg.toFixed(2).replace(".", ",")} kg`;
    const battery = `${product.specs.batteryWh} Wh`;

    const svg =
      entry.index === 1
        ? buildFrontViewSvg({
            brand,
            name: product.name,
            category: category?.name ?? "Laptop",
            categorySlug: category?.slug ?? "ultrabook",
            cpu: product.specs.cpu,
            gpu: product.specs.gpu,
            display: `${product.specs.displaySizeInch}" ${product.specs.displayRes} · ${product.specs.refreshRateHz}Hz`,
            weight,
            battery,
          })
        : buildRearPortViewSvg({
            brand,
            name: product.name,
            categorySlug: category?.slug ?? "ultrabook",
            ports: product.specs.ports,
            os: product.specs.os,
            weight,
            battery,
          });

    const jpgBuffer = await sharp(Buffer.from(svg))
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer();

    await fs.writeFile(outPath, jpgBuffer);
    created++;
    console.log(`[OK]   ${entry.filename} (${WIDTH}x${HEIGHT}, ${jpgBuffer.length} bytes)`);
  }

  console.log(`\nSelesai: ${created} dibuat, ${skipped} dilewati (total ${manifest.length} foto di seed-assets/products/).`);
}

main().catch((err) => {
  console.error("Gagal membuat placeholder foto:", err);
  process.exit(1);
});
