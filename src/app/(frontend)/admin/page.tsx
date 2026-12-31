import type { Metadata } from "next";

import { DashboardPage } from "@/views/admin/DashboardPage";

export const metadata: Metadata = {
  title: "Dashboard — CoreLab CMS",
  description: "Ringkasan omzet, pesanan, dan stok CoreLab.",
};

export default function Page() {
  return <DashboardPage />;
}
