"use client";

import { NUM, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductVariant } from "@/types/cms";

export function VariantSelector({
  variants,
  selectedId,
  onSelect,
  compact = false,
}: {
  variants: ProductVariant[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Pilih varian RAM dan SSD" className="flex flex-wrap gap-2">
      {variants.map((v) => {
        const selected = v.id === selectedId;
        return (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onSelect(v.id)}
            className={cn(
              "rounded-xl border px-3 py-2 text-left transition-colors hover:bg-accent",
              NUM,
              selected && "border-highlight ring-2 ring-highlight/40",
              v.stock <= 0 && "opacity-60",
            )}
          >
            <span className="block text-sm font-medium">{v.label}</span>
            {!compact && (
              <span className="block text-xs text-muted-foreground">
                {v.stock <= 0 ? "Stok habis" : formatRupiah(v.price)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
