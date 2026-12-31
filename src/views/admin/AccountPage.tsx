"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Eye, EyeOff, KeyRound, Loader2, Save, UserCheck } from "lucide-react";
import { toast } from "sonner";

import { AdminHeader, Field, Panel } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface AdminProfileInfo {
  id: string;
  name: string;
  email: string;
  role: string;
}

export function AccountPage({ initialUser }: { initialUser: AdminProfileInfo | null }) {
  const router = useRouter();
  const [name, setName] = useState(initialUser?.name ?? "");
  const [email, setEmail] = useState(initialUser?.email ?? "");
  const [savedEmail, setSavedEmail] = useState(initialUser?.email ?? "");
  const [profilePassword, setProfilePassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const emailChanged = email.trim().toLowerCase() !== savedEmail.trim().toLowerCase();

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingProfile) return;
    if (emailChanged && !profilePassword) {
      toast.error("Masukkan kata sandi saat ini untuk mengubah alamat email.");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          ...(emailChanged ? { currentPassword: profilePassword } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        user?: AdminProfileInfo;
      };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal menyimpan profil admin.");
        return;
      }
      if (data.user) {
        setName(data.user.name);
        setEmail(data.user.email);
        setSavedEmail(data.user.email);
      }
      setProfilePassword("");
      toast.success("Profil admin berhasil diperbarui.");
      router.refresh();
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingPassword) return;
    if (newPassword.length < 8) {
      toast.error("Kata sandi baru minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await fetch("/api/admin/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim() || "Admin FLAPTOP",
          email: savedEmail || email.trim(),
          currentPassword,
          newPassword,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        toast.error(data.error || "Gagal mengubah kata sandi.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Kata sandi berhasil diperbarui. Sesi login Anda tetap aktif.");
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <>
      <AdminHeader
        title="Akun Admin"
        description="Perbarui nama, email login, atau kata sandi akun admin Anda langsung dari panel ini (sinkron dengan /cms)."
      />

      {!initialUser ? (
        <Panel title="Sesi Tidak Ditemukan">
          <p className="p-5 text-sm text-muted-foreground">
            Silakan login terlebih dahulu melalui /panel-flaptop/login untuk mengelola akun admin.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel
            title="Profil Admin"
            description="Perubahan berlaku untuk Panel Admin & Database Lanjutan (CMS)."
            action={
              <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize text-muted-foreground">
                <UserCheck className="size-3.5" /> {initialUser.role}
              </span>
            }
          >
            <form onSubmit={handleSaveProfile} className="space-y-4 p-5">
              <Field label="Nama Tampilan" htmlFor="acc-name">
                <Input
                  id="acc-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Admin FLAPTOP"
                  required
                />
              </Field>
              <Field label="Email Login" htmlFor="acc-email">
                <Input
                  id="acc-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@flaptop.store"
                  required
                />
              </Field>
              {emailChanged && (
                <Field
                  label="Kata Sandi Saat Ini"
                  htmlFor="acc-profile-pass"
                  hint="Wajib diisi sebagai konfirmasi karena alamat email berubah."
                >
                  <Input
                    id="acc-profile-pass"
                    type="password"
                    value={profilePassword}
                    onChange={(e) => setProfilePassword(e.target.value)}
                    placeholder="Masukkan kata sandi saat ini"
                    required
                  />
                </Field>
              )}
              <Button type="submit" size="sm" disabled={savingProfile}>
                {savingProfile ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Menyimpan…
                  </>
                ) : (
                  <>
                    <Save className="size-4" /> Simpan Profil
                  </>
                )}
              </Button>
            </form>
          </Panel>

          <Panel
            title="Ubah Kata Sandi"
            description="Gunakan kombinasi huruf besar, huruf kecil, angka, dan simbol (min. 8 karakter)."
            action={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={showPasswords ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                onClick={() => setShowPasswords((v) => !v)}
              >
                {showPasswords ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            }
          >
            <form onSubmit={handleSavePassword} className="space-y-4 p-5">
              <Field label="Kata Sandi Saat Ini" htmlFor="acc-cur-pass">
                <Input
                  id="acc-cur-pass"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </Field>
              <Field label="Kata Sandi Baru" htmlFor="acc-new-pass">
                <Input
                  id="acc-new-pass"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </Field>
              <Field label="Konfirmasi Kata Sandi Baru" htmlFor="acc-cfm-pass">
                <Input
                  id="acc-cfm-pass"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </Field>
              <Button type="submit" size="sm" disabled={savingPassword}>
                {savingPassword ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Memperbarui…
                  </>
                ) : (
                  <>
                    <KeyRound className="size-4" /> Perbarui Kata Sandi
                  </>
                )}
              </Button>
            </form>
          </Panel>
        </div>
      )}
    </>
  );
}
