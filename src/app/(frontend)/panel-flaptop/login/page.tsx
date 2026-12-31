import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAuthenticatedAdminUser } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login — FLAPTOP Admin",
  description: "Masuk ke panel admin FLAPTOP.",
  robots: { index: false, follow: false },
};

export default async function PanelFlaptopLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirect?: string }>;
}) {
  const params = await searchParams;
  const user = await getAuthenticatedAdminUser();
  if (user) {
    const target =
      params.redirect &&
      params.redirect.startsWith("/panel-flaptop") &&
      !params.redirect.startsWith("/panel-flaptop/login")
        ? params.redirect
        : "/panel-flaptop";
    redirect(target);
  }

  return <AdminLoginForm redirectTo={params.redirect} />;
}
