import type { Metadata } from "next";

import { getAuthenticatedAdminUser } from "@/lib/admin-auth";
import { AccountPage } from "@/views/admin/AccountPage";

export const metadata: Metadata = {
  title: "Akun Admin — FLAPTOP Admin",
  description: "Kelola profil dan kata sandi akun admin FLAPTOP.",
};

export default async function Page() {
  const user = await getAuthenticatedAdminUser();
  const u = user as unknown as {
    id?: number | string;
    name?: string;
    email?: string;
    role?: string;
  } | null;

  return (
    <AccountPage
      initialUser={
        u?.id
          ? {
              id: String(u.id),
              name: String(u.name ?? ""),
              email: String(u.email ?? ""),
              role: String(u.role ?? "admin"),
            }
          : null
      }
    />
  );
}
