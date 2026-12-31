import { headers as nextHeaders } from "next/headers";
import { getPayload, type TypedUser } from "payload";

import config from "@payload-config";

export interface CustomAdminAuthResult {
  authorized: boolean;
  authEnforced: boolean;
  user: TypedUser | null;
}

/**
 * Guard berbasis env untuk Custom Admin UI (/admin/*) dan API-nya.
 * Set ENABLE_CUSTOM_ADMIN_AUTH="true" saat produksi agar mewajibkan login Payload (/cms).
 */
export function isCustomAdminAuthEnabled(): boolean {
  return process.env.ENABLE_CUSTOM_ADMIN_AUTH === "true";
}

export async function checkCustomAdminAuth(
  incomingHeaders?: Headers,
): Promise<CustomAdminAuthResult> {
  if (!isCustomAdminAuthEnabled()) {
    return { authorized: true, authEnforced: false, user: null };
  }

  const hdrs = incomingHeaders ?? (await nextHeaders());
  const payload = await getPayload({ config });
  const { user } = await payload.auth({ headers: hdrs });

  return {
    authorized: Boolean(user),
    authEnforced: true,
    user: user ?? null,
  };
}
