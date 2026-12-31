"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";

import { Field } from "@/components/admin/AdminLayout";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, generateSeoMeta, slugify, uid, variantLabel } from "@/lib/format";
import { CPU_SERIES, GPU_SERIES, RAM_OPTIONS, STORAGE_OPTIONS } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { CpuSeries, GpuSeries, Product, ProductVariant, PublishStatus } from "@/types/cms";

export function emptyProduct(brandId: string, categoryId: string): Product {
  const now = new Date().toISOString();
  return {
    id: uid("prod"),
    slug: "",
    name: "",
    brandId,
    categoryId,
    tagline: "",
    description: "",
    status: "draft",
    isFeatured: false,
    isNew: true,
    images: [{ id: uid("media"), url: "", alt: "" }],
    specs: {
      cpu: "",
      cpuSeries: "Intel Core Ultra",
      gpu: "",
      gpuSeries: "Integrated",
      displaySizeInch: 14,
      displayRes: "1920 × 1200 IPS",
      refreshRateHz: 60,
      weightKg: 1.4,
      batteryWh: 60,
      os: "Windows 11 Home",
      ports: [],
    },
    variants: [
      {
        id: uid("var"),
        sku: "",
        label: variantLabel(16, 512),
        ramGB: 16,
        storageGB: 512,
        price: 0,
        stock: 0,
      },
    ],
    basePrice: 0,
    rating: 0,
    reviewCount: 0,
    faqs: [],
    meta: {},
    createdAt: now,
    updatedAt: now,
  };
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b px-5 py-6 sm:px-6">
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function num(value: string): number {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

export function ProductDrawer({
  product,
  isNew,
  onClose,
}: {
  product: Product | null;
  isNew: boolean;
  onClose: () => void;
}) {
  if (!product) {
    return (
      <Sheet open={false} onOpenChange={onClose}>
        <SheetContent />
      </Sheet>
    );
  }
  return (
    <ProductDrawerForm
      key={`${product.id}-${product.updatedAt}`}
      product={product}
      isNew={isNew}
      onClose={onClose}
    />
  );
}

function ProductDrawerForm({
  product,
  isNew,
  onClose,
}: {
  product: Product;
  isNew: boolean;
  onClose: () => void;
}) {
  const { brands, categories, products, saveProduct, uploadMedia, brandName } = useStore();
  const [draft, setDraft] = useState<Product>(() => structuredClone(product));
  const [portsText, setPortsText] = useState(() => product.specs.ports.join("\n"));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [uploadingImageId, setUploadingImageId] = useState<string | null>(null);

  const patch = (p: Partial<Product>) => setDraft((d) => ({ ...d, ...p }));
  const patchSpecs = (p: Partial<Product["specs"]>) =>
    setDraft((d) => ({ ...d, specs: { ...d.specs, ...p } }));
  const patchVariant = (id: string, p: Partial<ProductVariant>) =>
    setDraft((d) => ({ ...d, variants: d.variants.map((v) => (v.id === id ? { ...v, ...p } : v)) }));
  const setOriginal = (id: string, value: number) =>
    setDraft((d) => ({
      ...d,
      variants: d.variants.map((v) => {
        if (v.id !== id) return v;
        const { originalPrice: _drop, ...rest } = v;
        return value > 0 ? { ...rest, originalPrice: value } : rest;
      }),
    }));

  const handleUploadImage = async (targetImgId: string | "new", file: File | undefined) => {
    if (!file) return;
    setUploadingImageId(targetImgId);
    const defaultAlt = draft.name.trim() || file.name.replace(/\.[^.]+$/, "");
    const uploaded = await uploadMedia(file, defaultAlt);
    setUploadingImageId(null);
    if (!uploaded) return;

    if (targetImgId === "new") {
      patch({
        images: [
          ...draft.images.filter((img) => img.url.trim().length > 0),
          { id: uploaded.id, url: uploaded.url, alt: uploaded.alt },
        ],
      });
    } else {
      patch({
        images: draft.images.map((x) =>
          x.id === targetImgId
            ? { id: uploaded.id, url: uploaded.url, alt: x.alt.trim() || uploaded.alt }
            : x,
        ),
      });
    }
  };

  const seo = generateSeoMeta(
    { ...draft, slug: draft.slug || slugify(draft.name) },
    brandName(draft.brandId),
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploadingImageId) return;
    const found: Record<string, string> = {};
    if (draft.name.trim().length < 3) found["name"] = "Nama produk minimal 3 karakter.";
    if (!brands.some((b) => b.id === draft.brandId)) found["brand"] = "Pilih merek.";
    if (!categories.some((c) => c.id === draft.categoryId)) found["category"] = "Pilih kategori.";
    if (!draft.specs.cpu.trim()) found["cpu"] = "Isi nama prosesor.";
    if (!draft.specs.gpu.trim()) found["gpu"] = "Isi nama kartu grafis.";
    if (draft.variants.length === 0) found["variants"] = "Tambahkan minimal satu varian.";
    else if (
      draft.variants.some(
        (v) => !(v.price > 0) || !v.sku.trim() || !(v.ramGB > 0) || !(v.storageGB > 0),
      )
    )
      found["variants"] = "Setiap varian butuh SKU, RAM, storage, dan harga lebih dari 0.";
    else {
      const skus = draft.variants.map((v) => v.sku.trim().toUpperCase());
      const otherSkus = products
        .filter((p) => p.id !== draft.id)
        .flatMap((p) => p.variants.map((v) => v.sku.toUpperCase()));
      if (new Set(skus).size !== skus.length || skus.some((s) => otherSkus.includes(s)))
        found["variants"] = "SKU harus unik di seluruh katalog.";
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const metaTitle = draft.meta.title?.trim();
    const metaDescription = draft.meta.description?.trim();
    setSaving(true);
    const ok = await saveProduct({
      ...draft,
      name: draft.name.trim(),
      slug: slugify(draft.slug || draft.name),
      tagline: draft.tagline.trim(),
      description: draft.description.trim(),
      images: draft.images
        .filter((img) => img.url.trim())
        .map((img) => ({
          ...img,
          url: img.url.trim(),
          alt: img.alt.trim() || draft.name.trim(),
        })),
      specs: {
        ...draft.specs,
        ports: portsText
          .split(/\n|,/)
          .map((p) => p.trim())
          .filter(Boolean),
      },
      variants: draft.variants.map((v) => ({ ...v, sku: v.sku.trim().toUpperCase() })),
      meta: {
        ...(metaTitle ? { title: metaTitle } : {}),
        ...(metaDescription ? { description: metaDescription } : {}),
      },
    });
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 bg-card p-0 sm:max-w-2xl">
        <div className="border-b px-5 py-4 sm:px-6">
          <SheetTitle className="tracking-tight">
            {isNew ? "Tambah Produk" : "Edit Produk"}
          </SheetTitle>
          <SheetDescription className="text-xs">
            Perubahan tersimpan ke Neon PostgreSQL &amp; langsung tampil di toko.
          </SheetDescription>
        </div>

        <form onSubmit={(e) => void submit(e)} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Section title="Informasi Umum">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nama produk" htmlFor="pd-name" error={errors["name"]}>
                  <Input
                    id="pd-name"
                    value={draft.name}
                    onChange={(e) => patch({ name: e.target.value })}
                  />
                </Field>
                <Field
                  label="Slug URL"
                  htmlFor="pd-slug"
                  hint={`/produk/${draft.slug || slugify(draft.name) || "nama-produk"}`}
                >
                  <Input
                    id="pd-slug"
                    value={draft.slug}
                    placeholder={slugify(draft.name)}
                    onChange={(e) => patch({ slug: slugify(e.target.value) })}
                  />
                </Field>
                <Field label="Merek" error={errors["brand"]}>
                  <Select value={draft.brandId} onValueChange={(v) => patch({ brandId: v })}>
                    <SelectTrigger aria-label="Merek">
                      <SelectValue placeholder="Pilih merek" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Kategori" error={errors["category"]}>
                  <Select value={draft.categoryId} onValueChange={(v) => patch({ categoryId: v })}>
                    <SelectTrigger aria-label="Kategori">
                      <SelectValue placeholder="Pilih kategori" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field label="Tagline" htmlFor="pd-tagline">
                <Input
                  id="pd-tagline"
                  value={draft.tagline}
                  onChange={(e) => patch({ tagline: e.target.value })}
                />
              </Field>
              <Field label="Deskripsi" htmlFor="pd-desc">
                <Textarea
                  id="pd-desc"
                  rows={4}
                  value={draft.description}
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Status">
                  <Select
                    value={draft.status}
                    onValueChange={(v) => patch({ status: v as PublishStatus })}
                  >
                    <SelectTrigger aria-label="Status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm sm:mt-5">
                  Pilihan Unggulan
                  <Switch
                    checked={draft.isFeatured}
                    onCheckedChange={(v) => patch({ isFeatured: v })}
                  />
                </label>
                <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm sm:mt-5">
                  Rilis Terbaru
                  <Switch checked={draft.isNew} onCheckedChange={(v) => patch({ isNew: v })} />
                </label>
              </div>
            </Section>

            <Section
              title="Varian (RAM / SSD)"
              description="Harga mulai di toko mengikuti varian termurah. Stok dihitung per varian."
            >
              <div className="space-y-3">
                {draft.variants.map((v, i) => (
                  <div key={v.id} className="rounded-xl border p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <p className={cn("text-xs font-medium", NUM)}>
                        Varian {i + 1} · {variantLabel(v.ramGB, v.storageGB)}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Hapus varian ${i + 1}`}
                        onClick={() =>
                          patch({ variants: draft.variants.filter((x) => x.id !== v.id) })
                        }
                      >
                        <Trash2 />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <Field label="RAM">
                        <Select
                          value={String(v.ramGB)}
                          onValueChange={(x) => patchVariant(v.id, { ramGB: Number(x) })}
                        >
                          <SelectTrigger aria-label={`RAM varian ${i + 1}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[...new Set([...RAM_OPTIONS, 24, 64, v.ramGB])]
                              .sort((a, b) => a - b)
                              .map((r) => (
                                <SelectItem key={r} value={String(r)}>
                                  {r}GB
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="Storage">
                        <Select
                          value={String(v.storageGB)}
                          onValueChange={(x) => patchVariant(v.id, { storageGB: Number(x) })}
                        >
                          <SelectTrigger aria-label={`Storage varian ${i + 1}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {[...new Set([256, ...STORAGE_OPTIONS, v.storageGB])]
                              .sort((a, b) => a - b)
                              .map((s) => (
                                <SelectItem key={s} value={String(s)}>
                                  {s >= 1024 ? `${s / 1024}TB` : `${s}GB`}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field label="SKU" htmlFor={`sku-${v.id}`} className="col-span-2 sm:col-span-1">
                        <Input
                          id={`sku-${v.id}`}
                          className={cn("uppercase", NUM)}
                          value={v.sku}
                          onChange={(e) => patchVariant(v.id, { sku: e.target.value })}
                        />
                      </Field>
                      <Field
                        label="Harga (Rp)"
                        htmlFor={`price-${v.id}`}
                        hint={v.price > 0 ? formatRupiah(v.price) : undefined}
                      >
                        <Input
                          id={`price-${v.id}`}
                          inputMode="numeric"
                          className={NUM}
                          value={v.price || ""}
                          onChange={(e) =>
                            patchVariant(v.id, { price: Math.round(num(e.target.value)) })
                          }
                        />
                      </Field>
                      <Field
                        label="Harga coret (opsional)"
                        htmlFor={`orig-${v.id}`}
                        hint={v.originalPrice ? formatRupiah(v.originalPrice) : undefined}
                      >
                        <Input
                          id={`orig-${v.id}`}
                          inputMode="numeric"
                          className={NUM}
                          value={v.originalPrice ?? ""}
                          onChange={(e) => setOriginal(v.id, Math.round(num(e.target.value)))}
                        />
                      </Field>
                      <Field label="Stok" htmlFor={`stock-${v.id}`}>
                        <Input
                          id={`stock-${v.id}`}
                          inputMode="numeric"
                          className={NUM}
                          value={v.stock}
                          onChange={(e) =>
                            patchVariant(v.id, { stock: Math.max(0, Math.floor(num(e.target.value))) })
                          }
                        />
                      </Field>
                    </div>
                  </div>
                ))}
              </div>
              {errors["variants"] && <p className="text-xs text-destructive">{errors["variants"]}</p>}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  patch({
                    variants: [
                      ...draft.variants,
                      {
                        id: uid("var"),
                        sku: "",
                        label: variantLabel(16, 1024),
                        ramGB: 16,
                        storageGB: 1024,
                        price: 0,
                        stock: 0,
                      },
                    ],
                  })
                }
              >
                <Plus /> Tambah Varian
              </Button>
            </Section>

            <Section title="Spesifikasi">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Prosesor (CPU)" htmlFor="pd-cpu" error={errors["cpu"]}>
                  <Input
                    id="pd-cpu"
                    value={draft.specs.cpu}
                    onChange={(e) => patchSpecs({ cpu: e.target.value })}
                  />
                </Field>
                <Field label="Seri CPU">
                  <Select
                    value={draft.specs.cpuSeries}
                    onValueChange={(v) => patchSpecs({ cpuSeries: v as CpuSeries })}
                  >
                    <SelectTrigger aria-label="Seri CPU">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CPU_SERIES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Kartu grafis (GPU)" htmlFor="pd-gpu" error={errors["gpu"]}>
                  <Input
                    id="pd-gpu"
                    value={draft.specs.gpu}
                    onChange={(e) => patchSpecs({ gpu: e.target.value })}
                  />
                </Field>
                <Field label="Seri GPU">
                  <Select
                    value={draft.specs.gpuSeries}
                    onValueChange={(v) => patchSpecs({ gpuSeries: v as GpuSeries })}
                  >
                    <SelectTrigger aria-label="Seri GPU">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GPU_SERIES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Ukuran layar (inci)" htmlFor="pd-size">
                  <Input
                    id="pd-size"
                    inputMode="decimal"
                    className={NUM}
                    defaultValue={draft.specs.displaySizeInch}
                    onChange={(e) => patchSpecs({ displaySizeInch: num(e.target.value) })}
                  />
                </Field>
                <Field label="Resolusi & panel" htmlFor="pd-res">
                  <Input
                    id="pd-res"
                    value={draft.specs.displayRes}
                    onChange={(e) => patchSpecs({ displayRes: e.target.value })}
                  />
                </Field>
                <Field label="Refresh rate (Hz)" htmlFor="pd-hz">
                  <Input
                    id="pd-hz"
                    inputMode="numeric"
                    className={NUM}
                    defaultValue={draft.specs.refreshRateHz}
                    onChange={(e) => patchSpecs({ refreshRateHz: Math.round(num(e.target.value)) })}
                  />
                </Field>
                <Field label="Berat (kg)" htmlFor="pd-weight">
                  <Input
                    id="pd-weight"
                    inputMode="decimal"
                    className={NUM}
                    defaultValue={draft.specs.weightKg}
                    onChange={(e) => patchSpecs({ weightKg: num(e.target.value) })}
                  />
                </Field>
                <Field label="Baterai (Wh)" htmlFor="pd-battery">
                  <Input
                    id="pd-battery"
                    inputMode="decimal"
                    className={NUM}
                    defaultValue={draft.specs.batteryWh}
                    onChange={(e) => patchSpecs({ batteryWh: num(e.target.value) })}
                  />
                </Field>
                <Field label="Sistem operasi" htmlFor="pd-os">
                  <Input
                    id="pd-os"
                    value={draft.specs.os}
                    onChange={(e) => patchSpecs({ os: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Port (satu per baris)" htmlFor="pd-ports">
                <Textarea
                  id="pd-ports"
                  rows={3}
                  value={portsText}
                  onChange={(e) => setPortsText(e.target.value)}
                />
              </Field>
            </Section>

            <Section
              title="Gambar (Vercel Blob)"
              description="Unggah langsung ke Payload Media (Vercel Blob, maks. 4,5 MB) atau tempel URL gambar rasio 4:3."
            >
              {draft.images.map((img, i) => {
                const inputId = `upload-img-${img.id}`;
                const busy = uploadingImageId === img.id;
                return (
                  <div key={img.id} className="flex gap-3">
                    <ProductImage src={img.url} alt="" className="w-20 shrink-0 self-start rounded-lg" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex gap-2">
                        <Input
                          aria-label={`URL gambar ${i + 1}`}
                          placeholder="https://…"
                          value={img.url}
                          onChange={(e) =>
                            patch({
                              images: draft.images.map((x) =>
                                x.id === img.id ? { ...x, url: e.target.value } : x,
                              ),
                            })
                          }
                        />
                        <input
                          id={inputId}
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            void handleUploadImage(img.id, file);
                            e.currentTarget.value = "";
                          }}
                        />
                        <Button type="button" variant="outline" size="sm" disabled={busy} asChild>
                          <label htmlFor={inputId} className="shrink-0 cursor-pointer">
                            {busy ? <Loader2 className="animate-spin" /> : <Upload />}
                            {busy ? "Mengunggah…" : "Ganti Foto"}
                          </label>
                        </Button>
                      </div>
                      <Input
                        aria-label={`Teks alternatif gambar ${i + 1}`}
                        placeholder="Teks alternatif"
                        value={img.alt}
                        onChange={(e) =>
                          patch({
                            images: draft.images.map((x) =>
                              x.id === img.id ? { ...x, alt: e.target.value } : x,
                            ),
                          })
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus gambar ${i + 1}`}
                      onClick={() =>
                        patch({ images: draft.images.filter((x) => x.id !== img.id) })
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                );
              })}

              <div className="flex flex-wrap gap-2">
                <input
                  id="upload-new-product-image"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void handleUploadImage("new", file);
                    e.currentTarget.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploadingImageId === "new"}
                  asChild
                >
                  <label htmlFor="upload-new-product-image" className="cursor-pointer">
                    {uploadingImageId === "new" ? <Loader2 className="animate-spin" /> : <Upload />}
                    {uploadingImageId === "new" ? "Mengunggah ke Blob…" : "Unggah Foto Baru (Blob)"}
                  </label>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    patch({ images: [...draft.images, { id: uid("media"), url: "", alt: "" }] })
                  }
                >
                  <Plus /> Tambah URL Manual
                </Button>
              </div>
            </Section>

            <Section title="SEO" description="Kosongkan untuk memakai metadata otomatis.">
              <Field label="Meta title" htmlFor="pd-mtitle">
                <Input
                  id="pd-mtitle"
                  value={draft.meta.title ?? ""}
                  onChange={(e) => patch({ meta: { ...draft.meta, title: e.target.value } })}
                />
              </Field>
              <Field label="Meta description" htmlFor="pd-mdesc" hint="Maksimal 160 karakter.">
                <Textarea
                  id="pd-mdesc"
                  rows={2}
                  value={draft.meta.description ?? ""}
                  onChange={(e) => patch({ meta: { ...draft.meta, description: e.target.value } })}
                />
              </Field>
              <div className="rounded-xl border p-4">
                <p className="text-[11px] text-muted-foreground">Pratinjau hasil pencarian</p>
                <p className="mt-1 truncate text-sm font-medium">{seo.title}</p>
                <p className="truncate text-xs text-muted-foreground">{seo.canonicalPath}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{seo.description}</p>
              </div>
            </Section>
          </div>

          <div className="flex items-center justify-between gap-2 border-t px-5 py-4 sm:px-6">
            <p className="min-w-0 truncate text-xs text-destructive">
              {Object.keys(errors).length > 0 ? "Periksa kembali isian yang ditandai." : ""}
            </p>
            <div className="flex shrink-0 gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button type="submit" disabled={saving || uploadingImageId !== null}>
                {saving ? "Menyimpan…" : "Simpan Produk"}
              </Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
