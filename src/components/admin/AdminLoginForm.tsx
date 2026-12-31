"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from "lucide-react";

import { FlaptopWordmark } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function sanitizeRedirect(raw?: string): string {
  if (!raw || !raw.startsWith("/panel-flaptop") || raw.startsWith("/panel-flaptop/login")) {
    return "/panel-flaptop";
  }
  return raw;
}

export function AdminLoginForm({ redirectTo }: { redirectTo?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      if (!res.ok) {
        let message = "Email atau kata sandi tidak valid.";
        try {
          const data = (await res.json()) as {
            errors?: Array<{ message?: string }>;
            message?: string;
          };
          if (res.status >= 500) {
            message = data.errors?.[0]?.message || data.message || "Gagal menghubungi server.";
          }
        } catch {
          // Gunakan pesan default
        }
        setError(message);
        setLoading(false);
        return;
      }

      // Full navigation agar Server Component menerima cookie payload-token terbaru
      window.location.assign(sanitizeRedirect(redirectTo));
    } catch {
      setError("Tidak dapat terhubung ke server. Coba beberapa saat lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2">
            <FlaptopWordmark className="text-[22px]" />
            <span className="rounded border px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              Admin
            </span>
          </div>
          <span className="flex size-8 items-center justify-center rounded-lg border bg-background text-muted-foreground">
            <Lock className="size-4" strokeWidth={1.75} />
          </span>
        </div>

        <div className="mt-6">
          <h1 className="text-lg font-semibold tracking-tight">Masuk ke Panel Admin</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Login satu pintu untuk mengakses Panel Admin dan Database Lanjutan (CMS).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="admin-email" className="text-xs font-medium text-muted-foreground">
              Email
            </Label>
            <Input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@flaptop.store"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password" className="text-xs font-medium text-muted-foreground">
              Kata Sandi
            </Label>
            <div className="relative">
              <Input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
            >
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Memverifikasi…
              </>
            ) : (
              "Masuk"
            )}
          </Button>
        </form>

        <div className="mt-6 border-t pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Kembali ke Toko
          </Link>
        </div>
      </div>
    </div>
  );
}
