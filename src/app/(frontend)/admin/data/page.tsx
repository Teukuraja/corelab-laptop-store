import type { Metadata } from "next";

import { DataPage } from "@/views/admin/DataPage";

export const metadata: Metadata = {
  title: "Data & Export — CoreLab CMS",
  description: "Export, import, dan reset data CoreLab.",
};

export default function Page() {
  return <DataPage />;
}
