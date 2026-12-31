import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, apiError, fetchStorefrontSnapshot } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await fetchStorefrontSnapshot();
    return NextResponse.json(snapshot, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return apiError(err, "Gagal memuat data toko.");
  }
}
