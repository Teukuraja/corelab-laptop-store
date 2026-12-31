"use client";

import { useState } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, uid } from "@/lib/format";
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

  const saveAllSettings = async () => {
    setSavingSettings(true);
    await updateSiteSettings(draft);
    setSavingSettings(false);
  };

  return (
    <>
      <AdminHeader
        title="Konten & Pengaturan Toko"
        description="Kelola identitas brand, SEO, kontak, beranda, FAQ toko, dan kupon diskon. Tersimpan langsung ke Neon DB & otomatis merevalidasi toko."
      >
        {dirty && (
          <Button
            size="sm"
            variant="outline"
            disabled={savingSettings}
            onClick={() => setDraftState({ base: siteSettings, value: siteSettings })}
          >
            Batalkan
          </Button>
        )}
        <Button size="sm" disabled={!dirty || savingSettings} onClick={() => void saveAllSettings()}>
          <Save className="size-4" />
          {savingSettings ? "Menyimpan…" : "Simpan Pengaturan"}
        </Button>
      </AdminHeader>

      <Tabs defaultValue="identitas" className="space-y-6">
        <TabsList className="h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="identitas">Identitas &amp; SEO</TabsTrigger>
          <TabsTrigger value="kontak">Kontak &amp; Sosial</TabsTrigger>
          <TabsTrigger value="beranda">Beranda &amp; Footer</TabsTrigger>
          <TabsTrigger value="faq">FAQ Toko ({draft.storeFaqs.length})</TabsTrigger>
          <TabsTrigger value="kupon">Kupon Diskon ({coupons.length})</TabsTrigger>
        </TabsList>

        {/* 1. Identitas & SEO */}
        <TabsContent value="identitas">
          <Panel
            title="Identitas Brand & Metadata SEO"
            description="Mengatur nama brand, judul tab browser, tagline, dan meta description secara dinamis di seluruh toko."
          >
            <div className="grid gap-5 p-5 lg:grid-cols-2">
              <Field label="Nama Brand" htmlFor="st-brand">
                <Input
                  id="st-brand"
                  value={draft.brandName}
                  onChange={(e) => set("brandName", e.target.value)}
                  placeholder="FLAPTOP"
                />
              </Field>
              <Field label="Judul Tab Browser (Site Title)" htmlFor="st-title">
                <Input
                  id="st-title"
                  value={draft.siteTitle}
                  onChange={(e) => set("siteTitle", e.target.value)}
                  placeholder="FLAPTOP — Toko Laptop Pilihan"
                />
              </Field>
              <Field label="Tagline Toko" htmlFor="st-tagline" className="lg:col-span-2">
                <Input
                  id="st-tagline"
                  value={draft.tagline}
                  onChange={(e) => set("tagline", e.target.value)}
                  placeholder="Toko laptop terkurasi dengan spesifikasi jujur dan garansi resmi."
                />
              </Field>
              <Field
                label="Deskripsi Meta SEO"
                htmlFor="st-meta-desc"
                hint={`${draft.metaDescription.length}/160 karakter disarankan`}
                className="lg:col-span-2"
              >
                <Textarea
                  id="st-meta-desc"
                  rows={3}
                  value={draft.metaDescription}
                  onChange={(e) => set("metaDescription", e.target.value)}
                />
              </Field>

              <div className="rounded-xl border bg-background/60 p-4 lg:col-span-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Pratinjau Tab &amp; Hasil Pencarian
                </p>
                <p className="mt-2 text-sm font-semibold text-highlight">
                  {draft.siteTitle || `${draft.brandName || "FLAPTOP"} — Toko Laptop Pilihan`}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                  {draft.metaDescription || draft.tagline}
                </p>
              </div>
            </div>
          </Panel>
        </TabsContent>

        {/* 2. Kontak & Sosial Media */}
        <TabsContent value="kontak">
          <Panel
            title="Kontak & Sosial Media"
            description="Tampil di footer toko dan dipakai sebagai tautan WhatsApp Admin & kanal resmi."
          >
            <div className="grid gap-5 p-5 lg:grid-cols-2">
              <Field
                label="Nomor WhatsApp Admin"
                htmlFor="st-wa-num"
                hint="Gunakan format internasional tanpa +, misal 6281234567890"
              >
                <Input
                  id="st-wa-num"
                  className={NUM}
                  value={draft.whatsappNumber}
                  onChange={(e) => set("whatsappNumber", e.target.value)}
                  placeholder="6281234567890"
                />
              </Field>
              <Field label="Email Bisnis" htmlFor="st-email">
                <Input
                  id="st-email"
                  type="email"
                  value={draft.businessEmail}
                  onChange={(e) => set("businessEmail", e.target.value)}
                  placeholder="admin@flaptop.store"
                />
              </Field>
              <Field
                label="Template Pesan WhatsApp Default"
                htmlFor="st-wa-msg"
                className="lg:col-span-2"
              >
                <Textarea
                  id="st-wa-msg"
                  rows={2}
                  value={draft.whatsappMessage}
                  onChange={(e) => set("whatsappMessage", e.target.value)}
                  placeholder="Halo Admin FLAPTOP, saya ingin konsultasi pilihan laptop..."
                />
              </Field>
              <Field label="Alamat Toko" htmlFor="st-address">
                <Input
                  id="st-address"
                  value={draft.storeAddress}
                  onChange={(e) => set("storeAddress", e.target.value)}
                  placeholder="Jakarta Selatan, Indonesia"
                />
              </Field>
              <Field label="Jam Operasional" htmlFor="st-hours">
                <Input
                  id="st-hours"
                  value={draft.operatingHours}
                  onChange={(e) => set("operatingHours", e.target.value)}
                  placeholder="Senin – Sabtu, 09.00 – 20.00 WIB"
                />
              </Field>
              <Field label="Link Instagram" htmlFor="st-ig">
                <Input
                  id="st-ig"
                  type="url"
                  value={draft.socialInstagram}
                  onChange={(e) => set("socialInstagram", e.target.value)}
                  placeholder="https://instagram.com/flaptop.store"
                />
              </Field>
              <Field label="Link TikTok" htmlFor="st-tt">
                <Input
                  id="st-tt"
                  type="url"
                  value={draft.socialTiktok}
                  onChange={(e) => set("socialTiktok", e.target.value)}
                  placeholder="https://tiktok.com/@flaptop.store"
                />
              </Field>
              <Field label="Link Tokopedia" htmlFor="st-tp">
                <Input
                  id="st-tp"
                  type="url"
                  value={draft.socialTokopedia}
                  onChange={(e) => set("socialTokopedia", e.target.value)}
                  placeholder="https://tokopedia.com/flaptopstore"
                />
              </Field>
              <Field label="Link Shopee" htmlFor="st-sp">
                <Input
                  id="st-sp"
                  type="url"
                  value={draft.socialShopee}
                  onChange={(e) => set("socialShopee", e.target.value)}
                  placeholder="https://shopee.co.id/flaptopstore"
                />
              </Field>
            </div>
          </Panel>
        </TabsContent>

        {/* 3. Konten Beranda, Promo & Footer */}
        <TabsContent value="beranda" className="space-y-6">
          <Panel
            title="Hero & Bar Pengumuman"
            description="Atur bar pengumuman atas, strip promo, headline hero, dan produk sorotan."
          >
            <div className="grid gap-5 p-5 lg:grid-cols-2">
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
              <Field label="Label tombol CTA utama" htmlFor="st-cta">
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
              <Field label="Strip promo beranda" htmlFor="st-promo">
                <Input
                  id="st-promo"
                  value={draft.promoStrip}
                  onChange={(e) => set("promoStrip", e.target.value)}
                />
              </Field>
            </div>
          </Panel>

          <Panel
            title="Keunggulan & Garansi Toko"
            description="Kartu jaminan yang tampil di beranda dan kolom jaminan footer."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  set("trustItems", [
                    ...draft.trustItems,
                    { id: uid("trust"), title: "", description: "" },
                  ])
                }
              >
                <Plus /> Tambah Keunggulan
              </Button>
            }
          >
            <div className="space-y-4 p-5">
              {draft.trustItems.length === 0 && (
                <p className="text-sm text-muted-foreground">Belum ada item keunggulan.</p>
              )}
              {draft.trustItems.map((t, i) => (
                <div key={t.id} className="grid gap-3 rounded-xl border p-4 lg:grid-cols-[1fr_1.5fr_auto]">
                  <Field label={`Judul #${i + 1}`} htmlFor={`st-trust-t-${t.id}`}>
                    <Input
                      id={`st-trust-t-${t.id}`}
                      value={t.title}
                      placeholder="Garansi Resmi 2 Tahun"
                      onChange={(e) =>
                        set(
                          "trustItems",
                          draft.trustItems.map((x) =>
                            x.id === t.id ? { ...x, title: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="Deskripsi" htmlFor={`st-trust-d-${t.id}`}>
                    <Input
                      id={`st-trust-d-${t.id}`}
                      value={t.description}
                      placeholder="Keterangan singkat..."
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
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus keunggulan ${i + 1}`}
                      onClick={() =>
                        set(
                          "trustItems",
                          draft.trustItems.filter((x) => x.id !== t.id),
                        )
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Footer & Copyright" description="Teks profil singkat dan hak cipta di bagian bawah toko.">
            <div className="grid gap-5 p-5">
              <Field label="Deskripsi Footer" htmlFor="st-footer-desc">
                <Textarea
                  id="st-footer-desc"
                  rows={2}
                  value={draft.footerDescription}
                  onChange={(e) => set("footerDescription", e.target.value)}
                />
              </Field>
              <Field label="Teks Copyright Footer" htmlFor="st-footer-copy">
                <Input
                  id="st-footer-copy"
                  value={draft.footerCopyright}
                  onChange={(e) => set("footerCopyright", e.target.value)}
                  placeholder="© 2026 FLAPTOP. Toko laptop terkurasi dengan garansi resmi."
                />
              </Field>
            </div>
          </Panel>
        </TabsContent>

        {/* 4. FAQ Toko */}
        <TabsContent value="faq">
          <Panel
            title="FAQ Toko"
            description="Daftar pertanyaan umum yang tampil di bagian bawah halaman beranda."
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  set("storeFaqs", [
                    ...draft.storeFaqs,
                    { id: uid("faq"), question: "", answer: "" },
                  ])
                }
              >
                <Plus /> Tambah FAQ
              </Button>
            }
          >
            <div className="space-y-4 p-5">
              {draft.storeFaqs.length === 0 && (
                <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  Belum ada FAQ toko. Klik &ldquo;Tambah FAQ&rdquo; untuk menambahkan pertanyaan umum.
                </p>
              )}
              {draft.storeFaqs.map((faq, i) => (
                <div key={faq.id} className="space-y-3 rounded-xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">FAQ #{i + 1}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus FAQ ${i + 1}`}
                      onClick={() =>
                        set(
                          "storeFaqs",
                          draft.storeFaqs.filter((x) => x.id !== faq.id),
                        )
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                  <Field label="Pertanyaan" htmlFor={`faq-q-${faq.id}`}>
                    <Input
                      id={`faq-q-${faq.id}`}
                      value={faq.question}
                      placeholder="Apakah semua laptop bergaransi resmi?"
                      onChange={(e) =>
                        set(
                          "storeFaqs",
                          draft.storeFaqs.map((x) =>
                            x.id === faq.id ? { ...x, question: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="Jawaban" htmlFor={`faq-a-${faq.id}`}>
                    <Textarea
                      id={`faq-a-${faq.id}`}
                      rows={2}
                      value={faq.answer}
                      placeholder="Ya, seluruh unit bergaransi resmi Indonesia..."
                      onChange={(e) =>
                        set(
                          "storeFaqs",
                          draft.storeFaqs.map((x) =>
                            x.id === faq.id ? { ...x, answer: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                </div>
              ))}
            </div>
          </Panel>
        </TabsContent>

        {/* 5. Kupon Diskon */}
        <TabsContent value="kupon">
          <Panel
            title="Kupon Diskon"
            description="Divalidasi langsung di keranjang & server checkout."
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
        </TabsContent>
      </Tabs>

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
                    onChange={(e) => setCoupon({ ...coupon, code: e.target.value.toUpperCase() })}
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
