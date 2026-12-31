import type { ReactNode } from "react";

import { StorefrontLayout } from "@/components/layout/StorefrontLayout";
import { StoreProvider } from "@/context/StoreContext";
import { fetchStorefrontSnapshot } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

export default async function StorefrontGroupLayout({ children }: { children: ReactNode }) {
  const initialData = await fetchStorefrontSnapshot();
  return (
    <StoreProvider initialData={initialData}>
      <StorefrontLayout>{children}</StorefrontLayout>
    </StoreProvider>
  );
}
