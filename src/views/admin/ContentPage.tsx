"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { AdminHeader, Field, Panel, TableWrap, td, th } from "@/components/admin/AdminLayout";
import { ConfirmAction } from "@/components/admin/ConfirmDelete";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Coupon, SiteSettings } from "@/types/cms";

interface CouponDraft {
  id?: string;
  code: string;
  type: Coupon["type"];
  value: string;
  minSpend: string;
  maxDiscount: string;
  isActive: boolean;
  description: string;
}
const toNumber = (s: string) => {
  const n = Number(s.replace(/[^\d]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

export function ContentPage() {
  const { siteSettings, products, coupons, updateSiteSettings, saveCoupon, deleteCoupon } =
    useStore();
  const [draftState, setDraftState] = useState<{ base: SiteSettings; value: SiteSettings }>({
    base: siteSettings,
    value: siteSettings,
  });
  const [coupon, setCoupon] = useState<CouponDraft | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingCoupon, setSavingCoupon] = useState(false);

  const draft = draftState.base === siteSettings ? draftState.value : siteSettings;

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setDraftState((prev) => {
      const current = prev.base === siteSettings ? prev.value : siteSettings;
      return { base: siteSettings, value: { ...current, [key]: value } };
    });
  const dirty = JSON.stringify(draft) !== JSON.stringify(siteSettings);
  const published = products.filter((p) => p.status === "published");

  return (
    <>
      <AdminHeader
        title="Konten & Promo"
        description="Atur tampilan beranda dan kupon diskon. Tersimpan langsung ke Neon & toko."
      />

      <Panel
        title="Pengaturan Beranda"
        description="Hero, bar pengumuman, dan strip promo"
        action={
          <Button
            size="sm"
            disabled={!dirty || savingSettings}
            onClick={async () => {
              setSavingSettings(true);
              await updateSiteSettings(draft);
              setSavingSettings(false);
            }}
          >
            {savingSettings ? "Menyimpan…" : "Simpan Konten"}
          </Button>
        }
      >
        <div className="grid gap-5 p-5 lg:grid-cols-2">
          <Field label="Headline hero" htmlFor="st-headline" className="lg:col-span-2">
            <Input
              id="st-headline"
              value={draft.heroHeadline}
              onChange={(e) => set("heroHeadline", e.target.value)}
            />
          </Field>
          <Field label="Subheadline hero" htmlFor="st-sub" className="lg:col-span-2">
            <Textarea
              id="st-sub"
              rows={2}
              value={draft.heroSubheadline}
              onChange={(e) => set("heroSubheadline", e.target.value)}
            />
          </Field>
          <Field label="Badge hero" htmlFor="st-badge">
            <Input
              id="st-badge"
              value={draft.heroBadge}
              onChange={(e) => set("heroBadge", e.target.value)}
            />
          </Field>
          <Field label="Label tombol utama" htmlFor="st-cta">
            <Input
              id="st-cta"
              value={draft.heroCtaLabel}
              onChange={(e) => set("heroCtaLabel", e.target.value)}
            />
          </Field>
          <Field label="Laptop sorotan hero">
            <Select value={draft.heroProductId} onValueChange={(v) => set("heroProductId", v)}>
              <SelectTrigger aria-label="Laptop sorotan hero">
                <SelectValue placeholder="Pilih laptop" />
              </SelectTrigger>
              <SelectContent>
                {published.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Strip promo" htmlFor="st-promo">
            <Input
              id="st-promo"
              value={draft.promoStrip}
              onChange={(e) => set("promoStrip", e.target.value)}
            />
          </Field>
          <Field label="Teks bar pengumuman" htmlFor="st-ann" className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <Input
                id="st-ann"
                value={draft.announcementText}
                onChange={(e) => set("announcementText", e.target.value)}
              />
              <label className="flex shrink-0 items-center gap-2 text-sm">
                <Switch
                  checked={draft.announcementActive}
                  onCheckedChange={(v) => set("announcementActive", v)}
                  aria-label="Tampilkan bar pengumuman"
                />
                Tampil
              </label>
            </div>
          </Field>
          {draft.trustItems.map((t, i) => (
            <Field
              key={t.id}
              label={`Jaminan ${i + 1}`}
              htmlFor={`st-trust-${t.id}`}
              className={i === 2 ? "lg:col-span-2" : ""}
            >
              <Input
                id={`st-trust-${t.id}`}
                value={t.title}
                onChange={(e) =>
                  set(
                    "trustItems",
                    draft.trustItems.map((x) => (x.id === t.id ? { ...x, title: e.target.value } : x)),
                  )
                }
              />
              <Input
                aria-label={`Deskripsi jaminan ${i + 1}`}
                value={t.description}
                onChange={(e) =>
                  set(
                    "trustItems",
                    draft.trustItems.map((x) =>
                      x.id === t.id ? { ...x, description: e.target.value } : x,
                    ),
                  )
                }
              />
            </Field>
          ))}
        </div>
      </Panel>

      <Panel
        className="mt-6"
        title="Kupon Diskon"
        description="Divalidasi langsung di keranjang & server checkout"
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              setCoupon({
                code: "",
                type: "nominal",
                value: "",
                minSpend: "",
                maxDiscount: "",
                isActive: true,
                description: "",
              })
            }
          >
            <Plus /> Tambah Kupon
          </Button>
        }
      >
        <TableWrap minWidth={720}>
          <thead>
            <tr className="border-b">
              <th className={th}>Kode</th>
              <th className={th}>Tipe</th>
              <th className={cn(th, "text-right")}>Nilai</th>
              <th className={cn(th, "text-right")}>Min. belanja</th>
              <th className={cn(th, "text-center")}>Aktif</th>
              <th className={cn(th, "text-right")}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  Belum ada kupon.
                </td>
              </tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id} className="border-b last:border-0">
                <td className={cn(td, "font-medium", NUM)}>{c.code}</td>
                <td className={td}>{c.type === "percent" ? "Persen" : "Nominal"}</td>
                <td className={cn(td, "text-right", NUM)}>
                  {c.type === "percent" ? `${c.value}%` : formatRupiah(c.value)}
                  {c.type === "percent" && c.maxDiscount !== undefined && (
                    <span className="block text-xs text-muted-foreground">
                      maks. {formatRupiah(c.maxDiscount)}
                    </span>
                  )}
                </td>
                <td className={cn(td, "text-right", NUM)}>{formatRupiah(c.minSpend)}</td>
                <td className={cn(td, "text-center")}>
                  <Switch
                    checked={c.isActive}
                    aria-label={`Kupon ${c.code} aktif`}
                    onCheckedChange={(v) => {
                      const { createdAt: _c, updatedAt: _u, ...rest } = c;
                      void saveCoupon({ ...rest, isActive: v });
                    }}
                  />
                </td>
                <td className={cn(td, "text-right")}>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Edit kupon ${c.code}`}
                      onClick={() =>
                        setCoupon({
                          id: c.id,
                          code: c.code,
                          type: c.type,
                          value: String(c.value),
                          minSpend: String(c.minSpend),
                          maxDiscount: c.maxDiscount !== undefined ? String(c.maxDiscount) : "",
                          isActive: c.isActive,
                          description: c.description ?? "",
                        })
                      }
                    >
                      <Pencil />
                    </Button>
                    <ConfirmAction
                      title={`Hapus kupon ${c.code}?`}
                      description="Pembeli tidak bisa lagi memakai kode ini di keranjang."
                      onConfirm={() => deleteCoupon(c.id)}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Hapus kupon ${c.code}`}
                        >
                          <Trash2 />
                        </Button>
                      }
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>

      <Dialog open={!!coupon} onOpenChange={(open) => !open && setCoupon(null)}>
        <DialogContent className="rounded-2xl bg-card sm:rounded-2xl">
          {coupon && (
            <form
              className="space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (savingCoupon) return;
                const maxDiscount = toNumber(coupon.maxDiscount);
                const description = coupon.description.trim();
                setSavingCoupon(true);
                const ok = await saveCoupon({
                  ...(coupon.id ? { id: coupon.id } : {}),
                  code: coupon.code,
                  type: coupon.type,
                  value: toNumber(coupon.value),
                  minSpend: toNumber(coupon.minSpend),
                  ...(coupon.type === "percent" && maxDiscount > 0 ? { maxDiscount } : {}),
                  isActive: coupon.isActive,
                  ...(description ? { description } : {}),
                });
                setSavingCoupon(false);
                if (ok) setCoupon(null);
              }}
            >
              <DialogHeader className="text-left">
                <DialogTitle>{coupon.id ? "Edit Kupon" : "Tambah Kupon"}</DialogTitle>
                <DialogDescription>Kode dipakai pembeli di keranjang belanja.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Kode kupon" htmlFor="cp-code">
                  <Input
                    id="cp-code"
                    className={cn("uppercase", NUM)}
                    value={coupon.code}
                    onChange={(e) =>
                      setCoupon({ ...coupon, code: e.target.value.toUpperCase() })
                    }
                    autoFocus
                  />
                </Field>
                <Field label="Tipe diskon">
                  <Select
                    value={coupon.type}
                    onValueChange={(v) => setCoupon({ ...coupon, type: v as Coupon["type"] })}
                  >
                    <SelectTrigger aria-label="Tipe diskon">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nominal">Nominal (Rp)</SelectItem>
                      <SelectItem value="percent">Persen (%)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field
                  label={coupon.type === "percent" ? "Nilai diskon (%)" : "Nilai potongan (Rp)"}
                  htmlFor="cp-value"
                >
                  <Input
                    id="cp-value"
                    inputMode="numeric"
                    className={NUM}
                    value={coupon.value}
                    onChange={(e) => setCoupon({ ...coupon, value: e.target.value })}
                  />
                </Field>
                <Field label="Minimal belanja (Rp)" htmlFor="cp-min">
                  <Input
                    id="cp-min"
                    inputMode="numeric"
                    className={NUM}
                    value={coupon.minSpend}
                    onChange={(e) => setCoupon({ ...coupon, minSpend: e.target.value })}
                  />
                </Field>
                {coupon.type === "percent" && (
                  <Field
                    label="Maksimal potongan (Rp, opsional)"
                    htmlFor="cp-max"
                    className="sm:col-span-2"
                  >
                    <Input
                      id="cp-max"
                      inputMode="numeric"
                      className={NUM}
                      value={coupon.maxDiscount}
                      onChange={(e) => setCoupon({ ...coupon, maxDiscount: e.target.value })}
                    />
                  </Field>
                )}
                <Field label="Deskripsi (opsional)" htmlFor="cp-desc" className="sm:col-span-2">
                  <Input
                    id="cp-desc"
                    value={coupon.description}
                    onChange={(e) => setCoupon({ ...coupon, description: e.target.value })}
                  />
                </Field>
              </div>
              <label className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                Kupon aktif
                <Switch
                  checked={coupon.isActive}
                  onCheckedChange={(v) => setCoupon({ ...coupon, isActive: v })}
                />
              </label>
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={() => setCoupon(null)}>
                  Batal
                </Button>
                <Button type="submit" disabled={savingCoupon}>
                  {savingCoupon ? "Menyimpan…" : "Simpan Kupon"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
