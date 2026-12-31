import type { Metadata } from "next";

import { DataPage } from "@/views/admin/DataPage";

export const metadata: Metadata = {
  title: "Data & Export — FLAPTOP Admin",
  description: "Export, import, dan reset data toko.",
};

export default function Page() {
  return <DataPage />;
}
