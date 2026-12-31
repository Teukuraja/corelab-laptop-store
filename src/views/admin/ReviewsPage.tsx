"use client";

import { useState } from "react";
import { BadgeCheck, Search, Trash2 } from "lucide-react";

import { AdminHeader, Panel, TableWrap, td, th } from "@/components/admin/AdminLayout";
import { ConfirmAction } from "@/components/admin/ConfirmDelete";
import { Stars } from "@/components/storefront/Badges";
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
import { NUM, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ReviewsPage() {
  const { reviews, getProduct, toggleReviewVerified, deleteReview } = useStore();
  const [query, setQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("semua");

  const q = query.trim().toLowerCase();
  const rows = [...reviews]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .filter((r) => {
      const productName = getProduct(r.productId)?.name ?? "";
      return (
        (ratingFilter === "semua" || String(r.rating) === ratingFilter) &&
        (!q || `${r.authorName} ${r.comment} ${productName}`.toLowerCase().includes(q))
      );
    });

  return (
    <>
      <AdminHeader
        title="Ulasan"
        description="Moderasi ulasan pembeli. Penghapusan otomatis menghitung ulang rating rata-rata produk di Neon."
      />
      <Panel>
        <div className="flex flex-col gap-2 border-b p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama penulis, komentar, atau produk"
              aria-label="Cari ulasan"
              className="pl-9"
            />
          </div>
          <Select value={ratingFilter} onValueChange={setRatingFilter}>
            <SelectTrigger className="sm:w-44" aria-label="Filter rating">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua rating</SelectItem>
              <SelectItem value="5">5 bintang</SelectItem>
              <SelectItem value="4">4 bintang</SelectItem>
              <SelectItem value="3">3 bintang</SelectItem>
              <SelectItem value="2">2 bintang</SelectItem>
              <SelectItem value="1">1 bintang</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <TableWrap minWidth={880}>
          <thead>
            <tr className="border-b">
              <th className={th}>Penulis</th>
              <th className={th}>Produk</th>
              <th className={th}>Rating</th>
              <th className={th}>Ulasan</th>
              <th className={cn(th, "text-center")}>Terverifikasi</th>
              <th className={cn(th, "text-right")}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-muted-foreground">
                  Tidak ada ulasan yang cocok.
                </td>
              </tr>
            )}
            {rows.map((r) => {
              const product = getProduct(r.productId);
              return (
                <tr key={r.id} className="border-b last:border-0 hover:bg-accent/50">
                  <td className={td}>
                    <p className="font-medium">{r.authorName}</p>
                    <p className={cn("text-xs text-muted-foreground", NUM)}>
                      {formatDate(r.createdAt)}
                    </p>
                  </td>
                  <td className={td}>
                    <p className="max-w-44 truncate text-sm">
                      {product?.name ?? "Produk dihapus"}
                    </p>
                  </td>
                  <td className={td}>
                    <Stars value={r.rating} />
                  </td>
                  <td className={td}>
                    <p className="max-w-md line-clamp-2 text-xs text-muted-foreground">
                      {r.comment}
                    </p>
                  </td>
                  <td className={cn(td, "text-center")}>
                    <div className="inline-flex items-center gap-2">
                      <Switch
                        checked={r.verified}
                        aria-label={`Verifikasi ulasan ${r.authorName}`}
                        onCheckedChange={(v) => void toggleReviewVerified(r.id, v)}
                      />
                      {r.verified && <BadgeCheck className="size-4 text-success" />}
                    </div>
                  </td>
                  <td className={cn(td, "text-right")}>
                    <ConfirmAction
                      title={`Hapus ulasan dari ${r.authorName}?`}
                      description="Ulasan akan dihapus dari halaman produk dan rating produk akan dihitung ulang."
                      onConfirm={() => deleteReview(r.id)}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Hapus ulasan ${r.authorName}`}
                        >
                          <Trash2 />
                        </Button>
                      }
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
        <p className={cn("border-t px-4 py-3 text-xs text-muted-foreground", NUM)}>
          Menampilkan {rows.length} dari {reviews.length} ulasan
        </p>
      </Panel>
    </>
  );
}
