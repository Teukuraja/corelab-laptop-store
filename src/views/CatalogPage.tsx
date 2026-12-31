"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { PageHeader } from "@/components/layout/StorefrontLayout";
import { FilterPanel } from "@/components/storefront/FilterPanel";
import { ProductCard, ProductGridSkeleton } from "@/components/storefront/ProductCard";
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
import { useStore } from "@/context/StoreContext";
import { parseCatalogSearch, serializeCatalogSearch } from "@/lib/catalog-search";
import {
  NUM,
  filterProducts,
  formatRupiah,
  formatStorage,
  sortProducts,
  type CatalogFilters,
} from "@/lib/format";
import { SCREEN_BUCKETS, SORT_OPTIONS, type SortKey } from "@/lib/store-config";
import { cn } from "@/lib/utils";

interface Chip {
  key: string;
  label: string;
  remove: (f: CatalogFilters) => CatalogFilters;
}

function without<K extends keyof CatalogFilters>(f: CatalogFilters, key: K): CatalogFilters {
  const next = { ...f };
  delete next[key];
  return next;
}

function dropValue<K extends "kategori" | "merek" | "cpu" | "gpu" | "layar" | "ram" | "storage">(
  f: CatalogFilters,
  key: K,
  value: string | number,
): CatalogFilters {
  const list = ((f[key] ?? []) as (string | number)[]).filter((v) => v !== value);
  if (list.length === 0) return without(f, key);
  return { ...f, [key]: list };
}

export function CatalogPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { products, brands, categories } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const searchKey = searchParams?.toString() ?? "";
  const filters = useMemo(
    () => parseCatalogSearch(new URLSearchParams(searchKey)),
    [searchKey],
  );

  const [loading, setLoading] = useState(false);
  const shimmerTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shimmerTimer.current !== null) window.clearTimeout(shimmerTimer.current);
    };
  }, []);

  const setFilters = (next: CatalogFilters) => {
    setLoading(true);
    if (shimmerTimer.current !== null) window.clearTimeout(shimmerTimer.current);
    shimmerTimer.current = window.setTimeout(() => setLoading(false), 220);
    const qs = serializeCatalogSearch(next);
    router.replace(`/katalog${qs}`, { scroll: false });
  };

  const query = filters.q ?? "";

  const results = useMemo(
    () => sortProducts(filterProducts(products, filters, { brands, categories }), filters.sort),
    [products, brands, categories, filters],
  );

  const chips: Chip[] = [
    ...(filters.q
      ? [{ key: "q", label: `Cari: “${filters.q}”`, remove: (f: CatalogFilters) => without(f, "q") }]
      : []),
    ...(filters.kategori ?? []).map((slug) => ({
      key: `kategori-${slug}`,
      label: categories.find((c) => c.slug === slug)?.name ?? slug,
      remove: (f: CatalogFilters) => dropValue(f, "kategori", slug),
    })),
    ...(filters.merek ?? []).map((slug) => ({
      key: `merek-${slug}`,
      label: brands.find((b) => b.slug === slug)?.name ?? slug,
      remove: (f: CatalogFilters) => dropValue(f, "merek", slug),
    })),
    ...(filters.cpu ?? []).map((v) => ({
      key: `cpu-${v}`,
      label: v,
      remove: (f: CatalogFilters) => dropValue(f, "cpu", v),
    })),
    ...(filters.ram ?? []).map((v) => ({
      key: `ram-${v}`,
      label: `RAM ${v}GB`,
      remove: (f: CatalogFilters) => dropValue(f, "ram", v),
    })),
    ...(filters.storage ?? []).map((v) => ({
      key: `storage-${v}`,
      label: `SSD ${formatStorage(v)}`,
      remove: (f: CatalogFilters) => dropValue(f, "storage", v),
    })),
    ...(filters.gpu ?? []).map((v) => ({
      key: `gpu-${v}`,
      label: v,
      remove: (f: CatalogFilters) => dropValue(f, "gpu", v),
    })),
    ...(filters.layar ?? []).map((v) => ({
      key: `layar-${v}`,
      label: `Layar ${SCREEN_BUCKETS.find((b) => b.id === v)?.label ?? v}`,
      remove: (f: CatalogFilters) => dropValue(f, "layar", v),
    })),
    ...(filters.minHarga !== undefined || filters.maxHarga !== undefined
      ? [
          {
            key: "harga",
            label:
              filters.minHarga !== undefined && filters.maxHarga !== undefined
                ? `${formatRupiah(filters.minHarga)} – ${formatRupiah(filters.maxHarga)}`
                : filters.minHarga !== undefined
                  ? `Di atas ${formatRupiah(filters.minHarga)}`
                  : `Di bawah ${formatRupiah(filters.maxHarga ?? 0)}`,
            remove: (f: CatalogFilters) => without(without(f, "minHarga"), "maxHarga"),
          },
        ]
      : []),
    ...(filters.stok
      ? [{ key: "stok", label: "Stok Tersedia", remove: (f: CatalogFilters) => without(f, "stok") }]
      : []),
  ];

  const resetAll = () => setFilters(filters.sort ? { sort: filters.sort } : {});

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHeader
        title="Katalog"
        description="Semua laptop yang siap dikirim hari ini. Saring sesuai kebutuhan Anda."
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden lg:block" aria-label="Filter katalog">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
            <FilterPanel filters={filters} onChange={setFilters} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => {
                  const value = e.target.value;
                  setFilters(value.trim() ? { ...filters, q: value } : without(filters, "q"));
                }}
                placeholder="Cari nama, merek, atau spesifikasi"
                aria-label="Cari laptop di katalog"
                className="bg-card pl-9"
              />
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 lg:hidden"
                onClick={() => setDrawerOpen(true)}
              >
                <SlidersHorizontal /> Filter
                {chips.length > 0 && (
                  <span
                    className={cn(
                      "rounded-full bg-highlight px-1.5 text-[10px] text-highlight-foreground",
                      NUM,
                    )}
                  >
                    {chips.length}
                  </span>
                )}
              </Button>
              <Select
                value={filters.sort ?? "terbaru"}
                onValueChange={(v) =>
                  setFilters(
                    v === "terbaru" ? without(filters, "sort") : { ...filters, sort: v as SortKey },
                  )
                }
              >
                <SelectTrigger className="w-full bg-card sm:w-48" aria-label="Urutkan">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <p className={cn("mr-1 text-sm text-muted-foreground", NUM)} aria-live="polite">
              {loading ? "Memuat laptop…" : `${results.length} laptop ditemukan`}
            </p>
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setFilters(chip.remove(filters))}
                aria-label={`Hapus filter ${chip.label}`}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border border-highlight/50 bg-highlight/10 px-2.5 py-1 text-xs text-foreground transition-colors hover:bg-highlight/20",
                  NUM,
                )}
              >
                {chip.label} <X className="size-3" />
              </button>
            ))}
            {chips.length > 0 && (
              <button
                type="button"
                onClick={resetAll}
                className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                Reset Semua
              </button>
            )}
          </div>

          {loading ? (
            <ProductGridSkeleton className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3" />
          ) : results.length === 0 ? (
            <div className="mt-6 rounded-2xl border p-10 text-center">
              <p className="font-medium">Tidak ada laptop yang cocok</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Coba longgarkan filter atau gunakan kata kunci lain.
              </p>
              <Button variant="outline" className="mt-4" onClick={resetAll}>
                Reset Semua Filter
              </Button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 3} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="flex w-[88%] flex-col gap-0 bg-card p-0 sm:max-w-sm">
          <div className="border-b px-5 py-4">
            <SheetTitle>Filter</SheetTitle>
            <SheetDescription className="sr-only">Saring katalog laptop</SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-2">
            <FilterPanel filters={filters} onChange={setFilters} idPrefix="m" />
          </div>
          <div className="flex gap-2 border-t p-4">
            <Button variant="outline" className="flex-1" onClick={resetAll}>
              Reset Semua
            </Button>
            <Button className="flex-1" onClick={() => setDrawerOpen(false)}>
              Lihat <span className={NUM}>{results.length}</span> laptop
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
