import type { Metadata } from "next";

import { DashboardPage } from "@/views/admin/DashboardPage";

export const metadata: Metadata = {
  title: "Dashboard — FLAPTOP Admin",
  description: "Ringkasan omzet, pesanan, dan stok toko.",
};

export default function Page() {
  return <DashboardPage />;
}
