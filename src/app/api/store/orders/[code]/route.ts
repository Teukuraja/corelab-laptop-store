import { NextResponse } from "next/server";

import { NO_STORE_HEADERS, apiError, findOrderByCode } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const order = await findOrderByCode(code);
    if (!order) {
      return NextResponse.json(
        { error: `Pesanan ${code} tidak ditemukan.` },
        { status: 404, headers: NO_STORE_HEADERS },
      );
    }
    return NextResponse.json({ order }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    return apiError(err, "Gagal mencari pesanan.");
  }
}
