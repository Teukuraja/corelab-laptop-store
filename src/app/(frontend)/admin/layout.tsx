import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { StoreProvider } from "@/context/StoreContext";
import { checkCustomAdminAuth } from "@/lib/admin-auth";
import { fetchAdminSnapshot } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function CustomAdminLayout({ children }: { children: ReactNode }) {
  const auth = await checkCustomAdminAuth();
  if (!auth.authorized) {
    redirect("/cms/login?redirect=/admin");
  }
  const initialData = await fetchAdminSnapshot();
  return (
    <StoreProvider initialData={initialData}>
      <AdminLayout>{children}</AdminLayout>
    </StoreProvider>
  );
}
