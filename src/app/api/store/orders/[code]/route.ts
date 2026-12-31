import { NextResponse } from "next/server";

import { apiError, findOrderByCode } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await context.params;
    const order = await findOrderByCode(code);
    if (!order) {
      return NextResponse.json({ error: `Pesanan ${code} tidak ditemukan.` }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (err) {
    return apiError(err, "Gagal mencari pesanan.");
  }
}
