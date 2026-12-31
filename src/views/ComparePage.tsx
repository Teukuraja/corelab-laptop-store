"use client";

import Link from "next/link";
import { useState } from "react";
import { X } from "lucide-react";

import { PageHeader } from "@/components/layout/StorefrontLayout";
import { defaultVariantId } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/context/StoreContext";
import { NUM, buildCompareRows, publishedProducts, totalStock } from "@/lib/format";
import { MAX_COMPARE } from "@/lib/store-config";
import { cn } from "@/lib/utils";

export function ComparePage() {
  const { compare, products, getProduct, setCompareSlot, clearCompare, addToCart, brandName } =
    useStore();
  const [onlyDiff, setOnlyDiff] = useState(false);
  const published = publishedProducts(products);
  const selected = compare.flatMap((id) => {
    const p = getProduct(id);
    return p && p.status === "published" ? [p] : [];
  });
  const slots = Array.from({ length: MAX_COMPARE }, (_, i) => selected[i]);
  const rows = buildCompareRows(selected).filter(
    (r) => !onlyDiff || selected.length < 2 || r.isDifferent,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Bandingkan"
        description="Pilih hingga tiga laptop. Nilai yang lebih baik otomatis ditandai Unggul."
      >
        <div className="flex shrink-0 items-center gap-4">
          <label htmlFor="only-diff" className="flex cursor-pointer items-center gap-2 text-sm">
            <Switch
              id="only-diff"
              checked={onlyDiff}
              onCheckedChange={setOnlyDiff}
              className="data-[state=checked]:bg-highlight"
            />
            Hanya tampilkan perbedaan
          </label>
          {selected.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearCompare}>
              Kosongkan
            </Button>
          )}
        </div>
      </PageHeader>

      <div className="mt-8 overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
          <colgroup>
            <col className="w-36" />
            <col />
            <col />
            <col />
          </colgroup>
          <thead>
            <tr className="border-b align-top">
              <th
                scope="col"
                className="sticky left-0 z-10 bg-card p-4 text-left text-xs font-medium text-muted-foreground"
              >
                Model
              </th>
              {slots.map((p, i) => (
                <th key={i} scope="col" className="border-l p-4 text-left font-normal">
                  <Select value={p?.id ?? ""} onValueChange={(id) => setCompareSlot(i, id)}>
                    <SelectTrigger
                      aria-label={`Pilih laptop untuk slot ${i + 1}`}
                      className="bg-background"
                    >
                      <SelectValue placeholder="Pilih laptop" />
                    </SelectTrigger>
                    <SelectContent>
                      {published.map((option) => (
                        <SelectItem
                          key={option.id}
                          value={option.id}
                          disabled={compare.includes(option.id) && option.id !== p?.id}
                        >
                          {option.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {p ? (
                    <div className="mt-3">
                      <div className="relative">
                        <Link href={`/produk/${p.slug}`}>
                          <ProductImage src={p.images[0]?.url} alt={p.name} className="rounded-xl" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setCompareSlot(i, null)}
                          aria-label={`Hapus ${p.name} dari perbandingan`}
                          className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full border bg-background"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <p className="mt-3 text-xs text-muted-foreground">{brandName(p.brandId)}</p>
                      <Link
                        href={`/produk/${p.slug}`}
                        className="block font-semibold leading-snug hover:underline"
                      >
                        {p.name}
                      </Link>
                      <Button
                        size="sm"
                        className="mt-3 w-full"
                        disabled={totalStock(p) <= 0}
                        onClick={() => {
                          const v = defaultVariantId(p);
                          if (v) addToCart(p.id, v);
                        }}
                      >
                        {totalStock(p) <= 0 ? "Stok Habis" : "+ Keranjang"}
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed text-center text-xs text-muted-foreground">
                      Slot kosong
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {selected.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-10 text-center text-muted-foreground">
                  Belum ada laptop yang dipilih. Gunakan pilihan di atas atau centang “Bandingkan”
                  pada kartu produk di{" "}
                  <Link href="/katalog" className="text-foreground underline underline-offset-4">
                    Katalog
                  </Link>
                  .
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-10 text-center text-muted-foreground">
                  Semua spesifikasi yang dibandingkan sama persis.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.key} className="border-b last:border-0">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-card p-4 text-left align-top text-xs font-medium text-muted-foreground"
                  >
                    {row.label}
                  </th>
                  {slots.map((p, i) => {
                    const winner = p !== undefined && row.winners.includes(i);
                    return (
                      <td
                        key={i}
                        className={cn("border-l p-4 align-top", NUM, winner && "bg-highlight/10")}
                      >
                        {p ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn(winner && "font-semibold")}>{row.values[i]}</span>
                            {winner && (
                              <span className="rounded-full bg-highlight px-2 py-0.5 text-[10px] font-semibold text-highlight-foreground">
                                Unggul
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">–</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
