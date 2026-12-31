"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Download, RotateCcw, Upload } from "lucide-react";
import { toast } from "sonner";

import { AdminHeader, Panel } from "@/components/admin/AdminLayout";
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
import { useStore } from "@/context/StoreContext";
import { MAX_IMPORT_BYTES, validateCmsImportPayload } from "@/lib/cms-schema";
import { NUM, SCHEMA_VERSION } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CmsExportPayload } from "@/types/cms";

interface PendingImport {
  filename: string;
  payload: CmsExportPayload;
  warnings: string[];
}

export function DataPage() {
  const {
    brands,
    categories,
    products,
    reviews,
    coupons,
    orders,
    exportData,
    importData,
    resetData,
  } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [importing, setImporting] = useState(false);

  const collections = [
    { slug: "brands", label: "Merek", count: brands.length },
    { slug: "categories", label: "Kategori", count: categories.length },
    { slug: "products", label: "Produk", count: products.length },
    { slug: "reviews", label: "Ulasan", count: reviews.length },
    { slug: "coupons", label: "Kupon", count: coupons.length },
    { slug: "orders", label: "Pesanan", count: orders.length },
    { slug: "siteSettings", label: "Pengaturan situs (global)", count: 1 },
  ];

  const download = async () => {
    const payload = await exportData();
    if (!payload) return;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `corelab-cms-${payload.exportedAt.slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Berkas JSON berhasil diunduh.");
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setImportErrors([]);
    if (file.size > MAX_IMPORT_BYTES) {
      toast.error("Ukuran berkas melebihi batas maksimal 5 MB.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(await file.text());
    } catch {
      toast.error("Berkas bukan JSON yang valid.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    const result = validateCmsImportPayload(rawJson);
    if (!result.ok || !result.data) {
      setImportErrors(result.errors);
      toast.error("Berkas JSON gagal validasi skema CoreLab.");
      if (fileRef.current) fileRef.current.value = "";
      return;
    }

    setPending({
      filename: file.name,
      payload: result.data,
      warnings: result.warnings,
    });
    if (fileRef.current) fileRef.current.value = "";
  };

  const confirmImport = async () => {
    if (!pending || importing) return;
    setImporting(true);
    const res = await importData(pending.payload);
    setImporting(false);
    if (!res.ok && res.errors) {
      setImportErrors(res.errors);
    }
    setPending(null);
  };

  return (
    <>
      <AdminHeader
        title="Data & Export"
        description="Cadangkan atau impor seluruh isi CMS Neon PostgreSQL dalam format JSON dengan validasi Zod ketat."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel title="Isi CMS saat ini" description={`Versi skema ${SCHEMA_VERSION}`}>
          <ul className="divide-y">
            {collections.map((c) => (
              <li
                key={c.slug}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
              >
                <span className="min-w-0">
                  <span className="block truncate">{c.label}</span>
                  <code className="text-xs text-muted-foreground">{c.slug}</code>
                </span>
                <span className={cn("shrink-0 font-medium", NUM)}>{c.count}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="space-y-6">
          <Panel
            title="Export JSON"
            description="Satu berkas berisi semua koleksi dan pengaturan situs dari Neon"
          >
            <div className="p-5">
              <Button onClick={() => void download()}>
                <Download /> Export JSON
              </Button>
            </div>
          </Panel>

          <Panel
            title="Import JSON"
            description="Validasi Zod ketat + konfirmasi pratinjau sebelum menimpa data"
          >
            <div className="space-y-3 p-5">
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                id="import-json"
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
              <Button variant="outline" asChild>
                <label htmlFor="import-json" className="cursor-pointer">
                  <Upload /> Pilih Berkas JSON
                </label>
              </Button>
              <p className="text-xs text-muted-foreground">
                Maksimal 5 MB. Keranjang, favorit, dan daftar banding dikosongkan setelah import.
              </p>
              {importErrors.length > 0 && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive">
                  <p className="font-medium">Validasi gagal ({importErrors.length} temuan):</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {importErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </Panel>

          <Panel
            title="Reset ke Data Awal"
            description="Kembalikan 12 laptop, 4 pesanan, dan 2 kupon bawaan (24 foto Vercel Blob tetap terjaga)"
          >
            <div className="p-5">
              <ConfirmAction
                title="Reset ke data awal?"
                description="Semua perubahan produk, pesanan, kupon, konten, keranjang, dan favorit di database akan dikembalikan ke data awal. Export dulu bila ingin menyimpan cadangan."
                confirmLabel="Ya, reset data"
                onConfirm={resetData}
                trigger={
                  <Button variant="outline">
                    <RotateCcw /> Reset ke Data Awal
                  </Button>
                }
              />
            </div>
          </Panel>
        </div>
      </div>

      <Dialog open={!!pending} onOpenChange={(open) => !open && !importing && setPending(null)}>
        <DialogContent className="rounded-2xl bg-card sm:rounded-2xl">
          {pending && (
            <>
              <DialogHeader className="text-left">
                <DialogTitle>Konfirmasi Import JSON</DialogTitle>
                <DialogDescription>
                  Berkas <code className="text-foreground">{pending.filename}</code> lolos validasi
                  Zod. Menimpa seluruh data di Neon PostgreSQL?
                </DialogDescription>
              </DialogHeader>
              <dl className={cn("grid grid-cols-2 gap-2 rounded-xl border p-3 text-xs", NUM)}>
                <div>Merek: <strong>{pending.payload.brands.length}</strong></div>
                <div>Kategori: <strong>{pending.payload.categories.length}</strong></div>
                <div>Produk: <strong>{pending.payload.products.length}</strong></div>
                <div>Ulasan: <strong>{pending.payload.reviews.length}</strong></div>
                <div>Kupon: <strong>{pending.payload.coupons.length}</strong></div>
                <div>Pesanan: <strong>{pending.payload.orders.length}</strong></div>
              </dl>
              {pending.warnings.length > 0 && (
                <div className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs">
                  <p className="flex items-center gap-1.5 font-medium text-warning">
                    <AlertTriangle className="size-3.5" /> Peringatan
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
                    {pending.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={importing}
                  onClick={() => setPending(null)}
                >
                  Batal
                </Button>
                <Button type="button" disabled={importing} onClick={() => void confirmImport()}>
                  {importing ? "Mengimpor ke Neon…" : "Ya, Timpa & Impor"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
