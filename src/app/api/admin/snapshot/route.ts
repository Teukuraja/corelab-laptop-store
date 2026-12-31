import { NextResponse } from "next/server";

import {
  NO_STORE_HEADERS,
  apiError,
  assertAdminApiAuth,
  fetchAdminSnapshot,
} from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const snapshot = await fetchAdminSnapshot();
    return NextResponse.json(snapshot, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return apiError(err, "Gagal memuat data admin.");
  }
}
