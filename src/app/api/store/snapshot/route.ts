import { NextResponse } from "next/server";

import { apiError, fetchStorefrontSnapshot } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await fetchStorefrontSnapshot();
    return NextResponse.json(snapshot);
  } catch (err) {
    return apiError(err, "Gagal memuat data toko.");
  }
}
