import path from "node:path";
import { fileURLToPath } from "node:url";

import dotenv from "dotenv";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(dirname, "..");

dotenv.config({ path: path.join(rootDir, ".env.local") });
dotenv.config({ path: path.join(rootDir, ".env") });

import { list } from "@vercel/blob";
import { getPayload } from "payload";

import { fetchFullCmsSnapshot } from "@/lib/cms-mapper";
import { validateCmsImportPayload } from "@/lib/cms-schema";
import { buildExportPayload } from "@/lib/format";

async function main() {
  const { default: config } = await import("@payload-config");
  const payload = await getPayload({ config });

  const [usersRes, mediaRes, snapshot, blobList] = await Promise.all([
    payload.find({ collection: "users", limit: 10, depth: 0 }),
    payload.find({ collection: "media", limit: 100, pagination: false, depth: 0 }),
    fetchFullCmsSnapshot(payload),
    process.env.BLOB_READ_WRITE_TOKEN
      ? list({ token: process.env.BLOB_READ_WRITE_TOKEN })
      : Promise.resolve({ blobs: [] }),
  ]);

  const blobMedia = mediaRes.docs.filter(
    (m) => typeof m.url === "string" && m.url.includes(".public.blob.vercel-storage.com"),
  );
  const productsWith2Images = snapshot.products.filter((p) => p.images.length === 2);
  const productsWithBlobUrls = snapshot.products.filter(
    (p) =>
      p.images.length === 2 &&
      p.images.every((img) => img.url.includes(".public.blob.vercel-storage.com")),
  );

  const ordersWithBlobThumbnails = snapshot.orders.filter(
    (o) =>
      o.items.length > 0 &&
      o.items.every((item) => item.imageUrl.includes(".public.blob.vercel-storage.com")),
  );
  const blobSizes = blobList.blobs.map((b) => b.size);
  const minBlobKB = blobSizes.length > 0 ? Math.round(Math.min(...blobSizes) / 1024) : 0;
  const maxBlobKB = blobSizes.length > 0 ? Math.round(Math.max(...blobSizes) / 1024) : 0;

  // Verifikasi 1 sampel URL Vercel Blob live (HTTP HEAD)
  let sampleBlobStatus = "tidak ada media";
  const sampleUrl = blobMedia[0]?.url;
  if (sampleUrl) {
    const res = await fetch(sampleUrl, { method: "HEAD" });
    sampleBlobStatus = `HTTP ${res.status} (${res.headers.get("content-type") || "-"}, ${res.headers.get("content-length") || "-"} bytes)`;
  }

  // Verifikasi seluruh snapshot Neon lolos skema Zod Import JSON 1-ke-1
  const exportPayload = buildExportPayload(snapshot);
  const zodCheck = validateCmsImportPayload(exportPayload);

  console.log("=== VERIFIKASI NEON POSTGRESQL & VERCEL BLOB ===");
  console.log(`Users            : ${usersRes.totalDocs}`);
  console.log(`Brands           : ${snapshot.brands.length}`);
  console.log(`Categories       : ${snapshot.categories.length}`);
  console.log(`Products         : ${snapshot.products.length}`);
  console.log(`  - 2 gambar     : ${productsWith2Images.length}/${snapshot.products.length}`);
  console.log(`  - URL Blob     : ${productsWithBlobUrls.length}/${snapshot.products.length}`);
  console.log(`Media (Neon)     : ${mediaRes.totalDocs}`);
  console.log(`Media (Blob URL) : ${blobMedia.length}/${mediaRes.totalDocs}`);
  console.log(`Blob Store (Live): ${blobList.blobs.length} objek (${minBlobKB}–${maxBlobKB} KB per foto)`);
  console.log(`Sample Blob HEAD : ${sampleBlobStatus}`);
  console.log(`Reviews          : ${snapshot.reviews.length}`);
  console.log(`Coupons          : ${snapshot.coupons.length}`);
  console.log(`Orders           : ${snapshot.orders.length}`);
  console.log(`  - Thumb Blob   : ${ordersWithBlobThumbnails.length}/${snapshot.orders.length}`);
  console.log(`SiteSettings     : heroProductId="${snapshot.siteSettings.heroProductId}", trustItems=${snapshot.siteSettings.trustItems.length}`);
  console.log(`Zod Export Check : ${zodCheck.ok ? "VALID" : "GAGAL"} (errors=${zodCheck.errors.length}, warnings=${zodCheck.warnings.length})`);

  if (!zodCheck.ok) {
    console.error("Zod errors:", zodCheck.errors);
    process.exit(1);
  }
  if (zodCheck.warnings.length > 0) {
    console.warn("Zod warnings:", zodCheck.warnings);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error("Gagal verifikasi DB:", err);
  process.exit(1);
});
