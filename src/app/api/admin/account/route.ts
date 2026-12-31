import { NextResponse } from "next/server";
import { z } from "zod";

import { checkCustomAdminAuth } from "@/lib/admin-auth";
import { apiError, getPayloadClient } from "@/lib/cms-server";

export const dynamic = "force-dynamic";

const updateAccountSchema = z
  .object({
    name: z.string().trim().min(1, "Nama wajib diisi.").max(100),
    email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword && data.newPassword.length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Kata sandi baru minimal 8 karakter.",
      });
    }
    if (data.newPassword && !data.currentPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["currentPassword"],
        message: "Masukkan kata sandi saat ini untuk mengubah kata sandi.",
      });
    }
  });

export async function GET(request: Request) {
  const auth = await checkCustomAdminAuth(request.headers);
  if (!auth.authorized || !auth.user) {
    return NextResponse.json(
      { error: "Akses admin memerlukan login (/panel-flaptop/login)." },
      { status: 401 },
    );
  }
  const u = auth.user as unknown as { id: number | string; name?: string; email?: string; role?: string };
  return NextResponse.json({
    user: {
      id: String(u.id),
      name: String(u.name ?? ""),
      email: String(u.email ?? ""),
      role: String(u.role ?? "admin"),
    },
  });
}

export async function PATCH(request: Request) {
  const auth = await checkCustomAdminAuth(request.headers);
  if (!auth.authorized || !auth.user) {
    return NextResponse.json(
      { error: "Akses admin memerlukan login (/panel-flaptop/login)." },
      { status: 401 },
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = updateAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data akun tidak valid." },
        { status: 400 },
      );
    }

    const input = parsed.data;
    const currentUser = auth.user as unknown as {
      id: number;
      name?: string;
      email: string;
      role?: string;
    };
    const emailChanged = input.email !== currentUser.email.toLowerCase();
    const passwordChanged = Boolean(input.newPassword && input.newPassword.length > 0);
    const payload = await getPayloadClient();

    if (emailChanged || passwordChanged) {
      if (!input.currentPassword) {
        return NextResponse.json(
          { error: "Masukkan kata sandi saat ini untuk mengubah email atau kata sandi." },
          { status: 400 },
        );
      }
      try {
        await payload.login({
          collection: "users",
          data: {
            email: currentUser.email,
            password: input.currentPassword,
          },
        });
      } catch {
        return NextResponse.json({ error: "Kata sandi saat ini tidak cocok." }, { status: 400 });
      }
    }

    const updated = await payload.update({
      collection: "users",
      id: currentUser.id,
      overrideAccess: true,
      data: {
        name: input.name,
        email: input.email,
        ...(passwordChanged && input.newPassword ? { password: input.newPassword } : {}),
      },
    });

    const response = NextResponse.json({
      ok: true,
      user: {
        id: String(updated.id),
        name: String(updated.name ?? ""),
        email: String(updated.email ?? ""),
        role: String(updated.role ?? "admin"),
      },
    });

    // Perbarui cookie payload-token bila email atau password berubah agar sesi tetap aktif
    if (emailChanged || passwordChanged) {
      const loginPassword = passwordChanged && input.newPassword ? input.newPassword : input.currentPassword!;
      const refreshed = await payload.login({
        collection: "users",
        data: {
          email: input.email,
          password: loginPassword,
        },
      });
      if (refreshed.token) {
        response.cookies.set("payload-token", refreshed.token, {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          ...(refreshed.exp ? { expires: new Date(refreshed.exp * 1000) } : {}),
        });
      }
    }

    return response;
  } catch (err) {
    return apiError(err, "Gagal memperbarui akun admin.");
  }
}
