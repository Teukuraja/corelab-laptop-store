import { NextResponse } from "next/server";

import { apiError, assertAdminApiAuth, getCoreLabPayload } from "@/lib/cms-server";

const MAX_UPLOAD_BYTES = 4_500_000; // Batas aman Vercel Serverless Function (4.5 MB)

export async function GET(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const payload = await getCoreLabPayload();
    const res = await payload.find({
      collection: "media",
      sort: "-createdAt",
      limit: 100,
      depth: 0,
    });
    const items = res.docs.map((m) => ({
      id: String(m.id),
      url: m.url ?? "",
      alt: m.alt ?? "",
      filename: m.filename ?? "",
    }));
    return NextResponse.json({ items });
  } catch (err) {
    return apiError(err, "Gagal mengambil daftar media.");
  }
}

export async function POST(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const altRaw = formData.get("alt");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Berkas gambar wajib dipilih." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "Hanya berkas gambar yang diizinkan." }, { status: 400 });
    }
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 4,5 MB." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").toLowerCase();
    const alt =
      typeof altRaw === "string" && altRaw.trim()
        ? altRaw.trim()
        : safeName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");

    const payload = await getCoreLabPayload();
    const created = await payload.create({
      collection: "media",
      data: { alt },
      file: {
        data: buffer,
        mimetype: file.type,
        name: safeName,
        size: buffer.length,
      },
    });

    return NextResponse.json(
      {
        media: {
          id: String(created.id),
          url: created.url ?? "",
          alt: created.alt ?? alt,
          filename: created.filename ?? safeName,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return apiError(err, "Gagal mengunggah gambar ke Vercel Blob.");
  }
}
