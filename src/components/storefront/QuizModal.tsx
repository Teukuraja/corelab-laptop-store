"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";

import { defaultVariantId } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, recommendLaptops, startingPrice, type QuizAnswers } from "@/lib/format";
import { cn } from "@/lib/utils";

const BUDGETS = [
  { id: "a", label: "Di bawah Rp 12 juta", min: 0, max: 12_000_000 },
  { id: "b", label: "Rp 12 – 20 juta", min: 12_000_000, max: 20_000_000 },
  { id: "c", label: "Rp 20 – 30 juta", min: 20_000_000, max: 30_000_000 },
  { id: "d", label: "Di atas Rp 30 juta", min: 30_000_000, max: 999_000_000 },
] as const;

const PRIORITIES = [
  { id: "mobilitas", label: "Mobilitas", hint: "Ringan dan baterai tahan lama" },
  { id: "performa", label: "Performa", hint: "Tenaga maksimal untuk kerja berat" },
  { id: "seimbang", label: "Seimbang", hint: "Cukup kencang, tetap enak dibawa" },
] as const;

const STEPS = ["Kebutuhan utama", "Range budget", "Prioritas"];

function Option({
  selected,
  onClick,
  title,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint?: string | undefined;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors hover:bg-accent",
        selected && "border-highlight ring-2 ring-highlight/40",
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      {selected && <Check className="size-4 shrink-0 text-highlight" />}
    </button>
  );
}

export function QuizModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { products, categories, addToCart, brandName } = useStore();
  const [step, setStep] = useState(0);
  const [need, setNeed] = useState<string | null>(null);
  const [budget, setBudget] = useState<(typeof BUDGETS)[number] | null>(null);
  const [priority, setPriority] = useState<QuizAnswers["priority"] | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories],
  );

  const results = useMemo(() => {
    if (step < 3 || !need || !budget || !priority) return [];
    return recommendLaptops(products, categories, {
      need,
      budgetMin: budget.min,
      budgetMax: budget.max,
      priority,
    });
  }, [step, need, budget, priority, products, categories]);

  const reset = () => {
    setStep(0);
    setNeed(null);
    setBudget(null);
    setPriority(null);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto rounded-2xl bg-card sm:rounded-2xl">
        <DialogHeader className="text-left">
          <DialogTitle className="text-xl tracking-tight">Panduan Pilih Laptop</DialogTitle>
          <DialogDescription>
            {step < 3
              ? `Langkah ${step + 1} dari 3 · ${STEPS[step] ?? ""}`
              : "Rekomendasi terbaik berdasarkan jawaban Anda"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-1.5" aria-hidden="true">
          {STEPS.map((s, i) => (
            <span
              key={s}
              className={cn("h-1 flex-1 rounded-full bg-border", i <= step && "bg-foreground")}
            />
          ))}
        </div>

        {step === 0 && (
          <div role="radiogroup" aria-label="Kebutuhan utama" className="grid gap-2 sm:grid-cols-2">
            {sortedCategories.map((c) => (
              <Option
                key={c.id}
                selected={need === c.slug}
                title={c.name}
                hint={c.description}
                onClick={() => {
                  setNeed(c.slug);
                  setStep(1);
                }}
              />
            ))}
          </div>
        )}

        {step === 1 && (
          <div role="radiogroup" aria-label="Range budget" className="grid gap-2">
            {BUDGETS.map((b) => (
              <Option
                key={b.id}
                selected={budget?.id === b.id}
                title={b.label}
                onClick={() => {
                  setBudget(b);
                  setStep(2);
                }}
              />
            ))}
          </div>
        )}

        {step === 2 && (
          <div role="radiogroup" aria-label="Prioritas" className="grid gap-2">
            {PRIORITIES.map((p) => (
              <Option
                key={p.id}
                selected={priority === p.id}
                title={p.label}
                hint={p.hint}
                onClick={() => {
                  setPriority(p.id);
                  setStep(3);
                }}
              />
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-2">
            {results.length === 0 && (
              <p className="rounded-xl border p-4 text-sm text-muted-foreground">
                Belum ada laptop yang cocok saat ini. Coba ubah budget atau prioritas Anda.
              </p>
            )}
            {results.map((p, i) => (
              <div key={p.id} className="flex items-center gap-3 rounded-xl border p-3">
                <ProductImage
                  src={p.images[0]?.url}
                  alt={p.name}
                  className="w-24 shrink-0 rounded-lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-muted-foreground">
                    {i === 0 ? "Paling cocok · " : ""}
                    {brandName(p.brandId)}
                  </p>
                  <Link
                    href={`/produk/${p.slug}`}
                    onClick={() => onOpenChange(false)}
                    className="block truncate text-sm font-semibold hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className={cn("text-sm", NUM)}>Mulai {formatRupiah(startingPrice(p))}</p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  onClick={() => {
                    const v = defaultVariantId(p);
                    if (v) addToCart(p.id, v);
                  }}
                >
                  + Keranjang
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          {step > 0 && step < 3 ? (
            <Button variant="ghost" size="sm" onClick={() => setStep(step - 1)}>
              <ArrowLeft /> Kembali
            </Button>
          ) : (
            <span />
          )}
          {step === 3 && (
            <Button variant="ghost" size="sm" onClick={reset}>
              <RotateCcw /> Ulangi kuis
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
