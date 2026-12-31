import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { StoreProvider } from "@/context/StoreContext";
import { checkCustomAdminAuth } from "@/lib/admin-auth";
import { fetchAdminSnapshot } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  const auth = await checkCustomAdminAuth();
  if (!auth.authorized) {
    redirect("/panel-flaptop/login");
  }
  const initialData = await fetchAdminSnapshot();
  return (
    <StoreProvider initialData={initialData}>
      <AdminLayout userEmail={auth.user?.email}>{children}</AdminLayout>
    </StoreProvider>
  );
}
