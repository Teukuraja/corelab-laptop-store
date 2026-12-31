"use client";

import { useRouter } from "next/navigation";
import { GitCompareArrows, Heart, LayoutGrid, PackageSearch, Settings2, Tag } from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, formatStorage, publishedProducts, startingPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { products, brands, categories, brandName, categoryName } = useStore();
  const router = useRouter();
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <DialogTitle className="sr-only">Pencarian FLAPTOP</DialogTitle>
      <DialogDescription className="sr-only">
        Cari laptop, merek, atau spesifikasi lalu tekan Enter.
      </DialogDescription>
      <CommandInput placeholder="Cari laptop, merek, atau spesifikasi…" />
      <CommandList>
        <CommandEmpty>Tidak ada hasil. Coba kata kunci lain, misalnya “RTX 4060”.</CommandEmpty>
        <CommandGroup heading="Laptop">
          {publishedProducts(products).map((p) => (
            <CommandItem
              key={p.id}
              value={`${p.name} ${p.id}`}
              keywords={[
                brandName(p.brandId),
                categoryName(p.categoryId),
                p.specs.cpu,
                p.specs.cpuSeries,
                p.specs.gpu,
                p.specs.gpuSeries,
                `${p.specs.refreshRateHz}Hz`,
                ...p.variants.flatMap((v) => [`${v.ramGB}GB`, formatStorage(v.storageGB)]),
              ]}
              onSelect={() => go(`/produk/${p.slug}`)}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {p.specs.cpu} · {p.specs.gpu}
                </p>
              </div>
              <span className={cn("shrink-0 text-xs text-muted-foreground", NUM)}>
                {formatRupiah(startingPrice(p))}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Merek">
          {brands.map((b) => (
            <CommandItem
              key={b.id}
              value={`merek ${b.name}`}
              onSelect={() => go(`/katalog?merek=${encodeURIComponent(b.slug)}`)}
            >
              <Tag /> {b.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Kategori">
          {categories.map((c) => (
            <CommandItem
              key={c.id}
              value={`kategori ${c.name}`}
              onSelect={() => go(`/katalog?kategori=${encodeURIComponent(c.slug)}`)}
            >
              <LayoutGrid /> {c.name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Halaman">
          <CommandItem value="halaman bandingkan" onSelect={() => go("/bandingkan")}>
            <GitCompareArrows /> Bandingkan
          </CommandItem>
          <CommandItem value="halaman favorit wishlist" onSelect={() => go("/favorit")}>
            <Heart /> Favorit
          </CommandItem>
          <CommandItem value="halaman lacak pesanan" onSelect={() => go("/lacak-pesanan")}>
            <PackageSearch /> Lacak Pesanan
          </CommandItem>
          <CommandItem value="halaman login admin panel flaptop" onSelect={() => go("/panel-flaptop")}>
            <Settings2 /> Login Admin
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
