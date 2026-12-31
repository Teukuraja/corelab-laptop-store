"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, formatStorage, priceBounds, type CatalogFilters } from "@/lib/format";
import {
  CPU_SERIES,
  GPU_SERIES,
  RAM_OPTIONS,
  SCREEN_BUCKETS,
  STORAGE_OPTIONS,
} from "@/lib/store-config";
import { cn } from "@/lib/utils";

type ListKey = "kategori" | "merek" | "cpu" | "gpu" | "layar" | "ram" | "storage";

function Group({
  title,
  count,
  children,
  defaultOpen = true,
}: {
  title: string;
  count: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="border-b py-3">
      <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between py-1 text-sm font-medium">
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && (
            <span
              className={cn(
                "rounded-full bg-highlight px-1.5 text-[10px] font-semibold text-highlight-foreground",
                NUM,
              )}
            >
              {count}
            </span>
          )}
        </span>
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-2.5 pb-1 pt-3">{children}</CollapsibleContent>
    </Collapsible>
  );
}

export function FilterPanel({
  filters,
  onChange,
  idPrefix = "d",
}: {
  filters: CatalogFilters;
  onChange: (next: CatalogFilters) => void;
  idPrefix?: string;
}) {
  const { brands, categories, products } = useStore();
  const bounds = priceBounds(products);
  const currentMin = Math.max(bounds.min, filters.minHarga ?? bounds.min);
  const currentMax = Math.min(bounds.max, filters.maxHarga ?? bounds.max);
  const [dragRange, setDragRange] = useState<[number, number] | null>(null);
  const range: [number, number] = dragRange ?? [currentMin, currentMax];

  const toggle = (key: ListKey, value: string | number) => {
    const list = (filters[key] ?? []) as (string | number)[];
    const nextList = list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
    const next: CatalogFilters = { ...filters };
    delete next[key];
    onChange(nextList.length > 0 ? { ...next, [key]: nextList } : next);
  };

  const option = (key: ListKey, value: string | number, label: string) => {
    const id = `${idPrefix}-${key}-${value}`;
    const checked = ((filters[key] ?? []) as (string | number)[]).includes(value);
    return (
      <div key={id} className="flex items-center gap-2.5">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={() => toggle(key, value)}
          className="data-[state=checked]:border-highlight data-[state=checked]:bg-highlight data-[state=checked]:text-highlight-foreground"
        />
        <label
          htmlFor={id}
          className={cn(
            "cursor-pointer text-sm text-muted-foreground",
            NUM,
            checked && "font-medium text-foreground",
          )}
        >
          {label}
        </label>
      </div>
    );
  };

  const commitRange = (value: number[]) => {
    setDragRange(null);
    const [min = bounds.min, max = bounds.max] = value;
    const next: CatalogFilters = { ...filters };
    delete next.minHarga;
    delete next.maxHarga;
    if (min > bounds.min) next.minHarga = min;
    if (max < bounds.max) next.maxHarga = max;
    onChange(next);
  };
  const priceActive = filters.minHarga !== undefined || filters.maxHarga !== undefined;

  return (
    <div>
      <div className="flex items-center justify-between border-b pb-4">
        <label htmlFor={`${idPrefix}-stok`} className="cursor-pointer text-sm font-medium">
          Stok Tersedia
        </label>
        <Switch
          id={`${idPrefix}-stok`}
          checked={!!filters.stok}
          onCheckedChange={(checked) => {
            const next: CatalogFilters = { ...filters };
            delete next.stok;
            onChange(checked ? { ...next, stok: true } : next);
          }}
          className="data-[state=checked]:bg-highlight"
        />
      </div>

      <Group title="Kategori" count={filters.kategori?.length ?? 0}>
        {[...categories]
          .sort((a, b) => a.order - b.order)
          .map((c) => option("kategori", c.slug, c.name))}
      </Group>
      <Group title="Merek" count={filters.merek?.length ?? 0}>
        {brands.map((b) => option("merek", b.slug, b.name))}
      </Group>
      <Group title="Rentang Harga" count={priceActive ? 1 : 0}>
        <Slider
          min={bounds.min}
          max={bounds.max}
          step={500_000}
          minStepsBetweenThumbs={1}
          value={range}
          onValueChange={(v) => setDragRange([v[0] ?? bounds.min, v[1] ?? bounds.max])}
          onValueCommit={commitRange}
          aria-label="Rentang harga"
          className={cn(
            "py-2",
            priceActive && "[&_[data-orientation=horizontal]>span]:bg-highlight",
          )}
        />
        <div className={cn("flex justify-between text-xs text-muted-foreground", NUM)}>
          <span>{formatRupiah(range[0])}</span>
          <span>{formatRupiah(range[1])}</span>
        </div>
      </Group>
      <Group title="Seri CPU" count={filters.cpu?.length ?? 0}>
        {CPU_SERIES.map((v) => option("cpu", v, v))}
      </Group>
      <Group title="RAM" count={filters.ram?.length ?? 0}>
        {RAM_OPTIONS.map((v) => option("ram", v, `${v}GB`))}
      </Group>
      <Group title="Storage" count={filters.storage?.length ?? 0}>
        {STORAGE_OPTIONS.map((v) => option("storage", v, formatStorage(v)))}
      </Group>
      <Group title="GPU" count={filters.gpu?.length ?? 0} defaultOpen={false}>
        {GPU_SERIES.map((v) => option("gpu", v, v))}
      </Group>
      <Group title="Ukuran Layar" count={filters.layar?.length ?? 0} defaultOpen={false}>
        {SCREEN_BUCKETS.map((b) => option("layar", b.id, b.label))}
      </Group>
    </div>
  );
}
