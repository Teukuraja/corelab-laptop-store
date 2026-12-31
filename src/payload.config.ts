import path from "node:path";
import { fileURLToPath } from "node:url";

import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import { buildConfig } from "payload";
import sharp from "sharp";

import { Brands } from "@/collections/Brands";
import { Categories } from "@/collections/Categories";
import { Coupons } from "@/collections/Coupons";
import { Media } from "@/collections/Media";
import { Orders } from "@/collections/Orders";
import { Products } from "@/collections/Products";
import { Reviews } from "@/collections/Reviews";
import { Users } from "@/collections/Users";
import { SiteSettings } from "@/globals/SiteSettings";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const rawBlobToken = process.env.BLOB_READ_WRITE_TOKEN?.trim() || "";
const hasValidBlobToken = /^vercel_blob_rw_[a-z\d]+_[a-z\d]+$/i.test(rawBlobToken);

export default buildConfig({
  routes: {
    // Payload Native Admin dipasang di /cms agar Custom Admin CoreLab tetap 1-ke-1 di /admin/*
    admin: "/cms",
  },
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
      importMapFile: path.resolve(dirname, "app/(payload)/cms/importMap.js"),
    },
    meta: {
      titleSuffix: " — CoreLab Payload CMS",
    },
  },
  collections: [Users, Media, Brands, Categories, Products, Reviews, Coupons, Orders],
  globals: [SiteSettings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "corelab-dev-secret-change-in-env-local",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || "",
    },
  }),
  sharp,
  plugins: [
    vercelBlobStorage({
      enabled: hasValidBlobToken,
      clientUploads: true,
      collections: {
        media: {
          // Layani foto produk langsung dari Edge CDN Vercel Blob tanpa melewati Serverless Function /api/media/file
          disablePayloadAccessControl: true,
        },
      },
      token: hasValidBlobToken ? rawBlobToken : "",
    }),
  ],
});
