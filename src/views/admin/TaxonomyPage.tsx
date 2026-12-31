"use client";

import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { AdminHeader, Field, Panel } from "@/components/admin/AdminLayout";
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
import { useStore } from "@/context/StoreContext";
import { NUM } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Item {
  id: string;
  name: string;
  slug: string;
  description?: string;
}
type SaveInput = { id?: string; name: string; description?: string };

function TaxonomyCard({
  kind,
  items,
  countFor,
  onSave,
  onDelete,
}: {
  kind: "Merek" | "Kategori";
  items: Item[];
  countFor: (id: string) => number;
  onSave: (input: SaveInput) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState<{ id?: string; name: string; description: string } | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const lower = kind.toLowerCase();

  return (
    <Panel
      title={kind}
      description={`${items.length} ${lower} · tampil sebagai filter di katalog`}
      action={
        <Button
          size="sm"
          variant="outline"
          onClick={() => setEditing({ name: "", description: "" })}
        >
          <Plus /> Tambah {kind}
        </Button>
      }
    >
      <ul className="divide-y">
        {items.length === 0 && (
          <li className="p-5 text-sm text-muted-foreground">
            Belum ada {lower}. Tambahkan yang pertama.
          </li>
        )}
        {items.map((item) => {
          const count = countFor(item.id);
          return (
            <li
              key={item.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className={cn("truncate text-xs text-muted-foreground", NUM)}>
                  /{item.slug} · {count} produk
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Edit ${lower} ${item.name}`}
                  onClick={() =>
                    setEditing({
                      id: item.id,
                      name: item.name,
                      description: item.description ?? "",
                    })
                  }
                >
                  <Pencil />
                </Button>
                <ConfirmAction
                  title={`Hapus ${lower} ${item.name}?`}
                  description={
                    count > 0
                      ? `${kind} ini masih dipakai ${count} produk dan tidak bisa dihapus sebelum produknya dipindahkan.`
                      : `${kind} akan hilang dari filter katalog.`
                  }
                  onConfirm={() => onDelete(item.id)}
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Hapus ${lower} ${item.name}`}
                    >
                      <Trash2 />
                    </Button>
                  }
                />
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="rounded-2xl bg-card sm:rounded-2xl">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editing || saving) return;
              const description = editing.description.trim();
              setSaving(true);
              const ok = await onSave({
                ...(editing.id ? { id: editing.id } : {}),
                name: editing.name,
                ...(description ? { description } : {}),
              });
              setSaving(false);
              if (ok) setEditing(null);
            }}
          >
            <DialogHeader className="text-left">
              <DialogTitle>{editing?.id ? `Edit ${kind}` : `Tambah ${kind}`}</DialogTitle>
              <DialogDescription>Slug dibuat otomatis dari nama.</DialogDescription>
            </DialogHeader>
            <Field label={`Nama ${lower}`} htmlFor={`tx-name-${kind}`}>
              <Input
                id={`tx-name-${kind}`}
                value={editing?.name ?? ""}
                onChange={(e) => setEditing((s) => (s ? { ...s, name: e.target.value } : s))}
                autoFocus
              />
            </Field>
            <Field label="Deskripsi singkat (opsional)" htmlFor={`tx-desc-${kind}`}>
              <Input
                id={`tx-desc-${kind}`}
                value={editing?.description ?? ""}
                onChange={(e) => setEditing((s) => (s ? { ...s, description: e.target.value } : s))}
              />
            </Field>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan…" : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Panel>
  );
}

export function TaxonomyPage() {
  const { brands, categories, products, saveBrand, deleteBrand, saveCategory, deleteCategory } =
    useStore();
  return (
    <>
      <AdminHeader
        title="Merek & Kategori"
        description="Perubahan di sini langsung muncul di filter katalog dan pil kategori di beranda."
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <TaxonomyCard
          kind="Merek"
          items={brands}
          countFor={(id) => products.filter((p) => p.brandId === id).length}
          onSave={saveBrand}
          onDelete={deleteBrand}
        />
        <TaxonomyCard
          kind="Kategori"
          items={[...categories].sort((a, b) => a.order - b.order)}
          countFor={(id) => products.filter((p) => p.categoryId === id).length}
          onSave={saveCategory}
          onDelete={deleteCategory}
        />
      </div>
    </>
  );
}
