"use client";

import { useState } from "react";
import { Copy, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { AdminHeader, Panel, PublishPill, TableWrap, td, th } from "@/components/admin/AdminLayout";
import { ConfirmAction } from "@/components/admin/ConfirmDelete";
import { ProductDrawer, emptyProduct } from "@/components/admin/ProductDrawer";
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
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, startingPrice, totalStock } from "@/lib/format";
import { LOW_STOCK_THRESHOLD } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/cms";

export function ProductsPage() {
  const {
    products,
    brands,
    categories,
    brandName,
    categoryName,
    patchProduct,
    deleteProduct,
    duplicateProduct,
  } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("semua");
  const [brand, setBrand] = useState("semua");
  const [editing, setEditing] = useState<{ product: Product; isNew: boolean } | null>(null);

  const q = query.trim().toLowerCase();
  const rows = products.filter(
    (p) =>
      (status === "semua" || p.status === status) &&
      (brand === "semua" || p.brandId === brand) &&
      (!q ||
        `${p.name} ${brandName(p.brandId)} ${p.variants.map((v) => v.sku).join(" ")}`
          .toLowerCase()
          .includes(q)),
  );

  return (
    <>
      <AdminHeader
        title="Produk"
        description="Kelola katalog, varian, harga, stok, dan foto Vercel Blob. Hanya produk Published yang tampil di toko."
      >
        <Button
          disabled={brands.length === 0 || categories.length === 0}
          onClick={() =>
            setEditing({
              product: emptyProduct(brands[0]?.id ?? "", categories[0]?.id ?? ""),
              isNew: true,
            })
          }
        >
          <Plus /> Tambah Produk
        </Button>
      </AdminHeader>

      <Panel>
        <div className="flex flex-col gap-2 border-b p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, merek, atau SKU"
              aria-label="Cari produk"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="sm:w-40" aria-label="Filter status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua status</SelectItem>
              <SelectItem value="published">Published</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
          <Select value={brand} onValueChange={setBrand}>
            <SelectTrigger className="sm:w-40" aria-label="Filter merek">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua merek</SelectItem>
              {brands.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <TableWrap minWidth={980}>
          <thead>
            <tr className="border-b">
              <th className={th}>Produk</th>
              <th className={th}>Merek</th>
              <th className={th}>Status</th>
              <th className={cn(th, "text-right")}>Harga mulai</th>
              <th className={cn(th, "text-right")}>Stok</th>
              <th className={cn(th, "text-center")}>Unggulan</th>
              <th className={cn(th, "text-center")}>Baru</th>
              <th className={cn(th, "text-right")}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="p-10 text-center text-muted-foreground">
                  Tidak ada produk yang cocok dengan pencarian.
                </td>
              </tr>
            )}
            {rows.map((p) => {
              const stock = totalStock(p);
              return (
                <tr
                  key={p.id}
                  className="border-b transition-colors last:border-0 hover:bg-accent/50"
                >
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ProductImage
                        src={p.images[0]?.url}
                        alt=""
                        sizes="56px"
                        className="w-14 shrink-0 rounded-md"
                      />
                      <div className="min-w-0">
                        <p className="max-w-56 truncate font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {categoryName(p.categoryId)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className={td}>{brandName(p.brandId)}</td>
                  <td className={td}>
                    <button
                      type="button"
                      onClick={() =>
                        void patchProduct(p.id, {
                          status: p.status === "published" ? "draft" : "published",
                        })
                      }
                      aria-label={`Ubah status ${p.name}`}
                      title="Klik untuk mengubah status"
                    >
                      <PublishPill status={p.status} />
                    </button>
                  </td>
                  <td className={cn(td, "text-right", NUM)}>{formatRupiah(startingPrice(p))}</td>
                  <td
                    className={cn(
                      td,
                      "text-right",
                      NUM,
                      stock === 0 ? "text-destructive" : stock <= LOW_STOCK_THRESHOLD && "text-warning",
                    )}
                  >
                    {stock}
                  </td>
                  <td className={cn(td, "text-center")}>
                    <Switch
                      checked={p.isFeatured}
                      onCheckedChange={(v) => void patchProduct(p.id, { isFeatured: v })}
                      aria-label={`Unggulan: ${p.name}`}
                    />
                  </td>
                  <td className={cn(td, "text-center")}>
                    <Switch
                      checked={p.isNew}
                      onCheckedChange={(v) => void patchProduct(p.id, { isNew: v })}
                      aria-label={`Rilis terbaru: ${p.name}`}
                    />
                  </td>
                  <td className={cn(td, "text-right")}>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${p.name}`}
                        onClick={() => setEditing({ product: p, isNew: false })}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Duplikat ${p.name}`}
                        onClick={() => void duplicateProduct(p.id)}
                      >
                        <Copy />
                      </Button>
                      <ConfirmAction
                        title={`Hapus ${p.name}?`}
                        description="Produk beserta ulasannya akan dihapus dari katalog, keranjang, dan favorit. Riwayat pesanan tetap tersimpan."
                        onConfirm={() => deleteProduct(p.id)}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${p.name}`}>
                            <Trash2 />
                          </Button>
                        }
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
        <p className={cn("border-t px-4 py-3 text-xs text-muted-foreground", NUM)}>
          Menampilkan {rows.length} dari {products.length} produk
        </p>
      </Panel>

      <ProductDrawer
        product={editing?.product ?? null}
        isNew={editing?.isNew ?? false}
        onClose={() => setEditing(null)}
      />
    </>
  );
}
