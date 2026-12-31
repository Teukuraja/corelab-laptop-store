import type { Metadata } from "next";

import { OrdersPage } from "@/views/admin/OrdersPage";

export const metadata: Metadata = {
  title: "Pesanan — CoreLab CMS",
  description: "Kelola pesanan dan status pengiriman CoreLab.",
};

export default function Page() {
  return <OrdersPage />;
}
