import type { Metadata } from "next";

import { OrdersPage } from "@/views/admin/OrdersPage";

export const metadata: Metadata = {
  title: "Pesanan — FLAPTOP Admin",
  description: "Kelola pesanan dan status pengiriman.",
};

export default function Page() {
  return <OrdersPage />;
}
