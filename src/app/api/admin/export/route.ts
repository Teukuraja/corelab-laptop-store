import { NextResponse } from "next/server";

import { apiError, assertAdminApiAuth, fetchAdminSnapshot } from "@/lib/cms-server";
import { buildExportPayload } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await assertAdminApiAuth(request);
  if (denied) return denied;
  try {
    const snapshot = await fetchAdminSnapshot();
    const payload = buildExportPayload(snapshot);
    return NextResponse.json(payload);
  } catch (err) {
    return apiError(err, "Gagal mengekspor data CMS.");
  }
}
