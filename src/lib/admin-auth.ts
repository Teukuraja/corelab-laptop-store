import { headers as nextHeaders } from "next/headers";
import { getPayload, type TypedUser } from "payload";

import config from "@payload-config";

export interface CustomAdminAuthResult {
  authorized: boolean;
  authEnforced: boolean;
  user: TypedUser | null;
}

/**
 * Guard berbasis env untuk Custom Admin UI (/panel-flaptop/*) dan API-nya (/api/admin/*).
 * Set ENABLE_CUSTOM_ADMIN_AUTH="true" agar mewajibkan login satu pintu Payload (cookie payload-token).
 */
export function isCustomAdminAuthEnabled(): boolean {
  return process.env.ENABLE_CUSTOM_ADMIN_AUTH === "true";
}

export async function getAuthenticatedAdminUser(
  incomingHeaders?: Headers,
): Promise<TypedUser | null> {
  try {
    const hdrs = incomingHeaders ?? (await nextHeaders());
    const payload = await getPayload({ config });
    const { user } = await payload.auth({ headers: hdrs });
    return user ?? null;
  } catch {
    return null;
  }
}

export async function checkCustomAdminAuth(
  incomingHeaders?: Headers,
): Promise<CustomAdminAuthResult> {
  if (!isCustomAdminAuthEnabled()) {
    const user = await getAuthenticatedAdminUser(incomingHeaders);
    return { authorized: true, authEnforced: false, user };
  }

  const user = await getAuthenticatedAdminUser(incomingHeaders);

  return {
    authorized: Boolean(user),
    authEnforced: true,
    user,
  };
}
