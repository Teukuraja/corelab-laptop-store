import { Star } from "lucide-react";

import { NUM, formatNumber, stockLabel, stockState } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StockBadge({ stock, className }: { stock: number; className?: string }) {
  const state = stockState(stock);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        NUM,
        state === "tersedia" && "text-success",
        state === "menipis" && "text-warning",
        state === "habis" && "text-muted-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          state === "tersedia" && "bg-success",
          state === "menipis" && "bg-warning",
          state === "habis" && "bg-muted-foreground",
        )}
      />
      {stockLabel(stock)}
    </span>
  );
}

export function Rating({
  rating,
  count,
  className,
}: {
  rating: number;
  count?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", NUM, className)}>
      <Star className="size-3.5 fill-foreground text-foreground" />
      <span className="font-medium text-foreground">
        {rating > 0 ? formatNumber(rating, 1) : "Baru"}
      </span>
      {count !== undefined && <span>({count} ulasan)</span>}
    </span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} aria-label={`${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            "size-3.5",
            n <= Math.round(value) ? "fill-foreground text-foreground" : "text-border",
          )}
        />
      ))}
    </span>
  );
}

export function SpecBadge({ children }: { children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border bg-secondary px-1.5 py-0.5 text-[11px] text-muted-foreground",
        NUM,
      )}
    >
      {children}
    </span>
  );
}
