"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { BadgeCheck, ChevronRight, GitCompareArrows, Heart, ShoppingBag, Star } from "lucide-react";

import { Rating, Stars, StockBadge } from "@/components/storefront/Badges";
import { ProductCard, defaultVariantId } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { VariantSelector } from "@/components/storefront/VariantSelector";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import {
  NUM,
  discountPercent,
  formatDate,
  formatNumber,
  formatRupiah,
  formatStorage,
  publishedProducts,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product, ProductVariant, Review } from "@/types/cms";

function specGroups(product: Product, variant: ProductVariant) {
  const s = product.specs;
  return [
    {
      title: "Performa",
      rows: [
        ["Prosesor", s.cpu],
        ["Seri CPU", s.cpuSeries],
        ["Kartu grafis", s.gpu],
        ["RAM", `${variant.ramGB}GB`],
        ["Penyimpanan", `SSD ${formatStorage(variant.storageGB)}`],
      ],
    },
    {
      title: "Layar",
      rows: [
        ["Ukuran", `${formatNumber(s.displaySizeInch, 1)} inci`],
        ["Resolusi & panel", s.displayRes],
        ["Refresh rate", `${s.refreshRateHz} Hz`],
      ],
    },
    {
      title: "Desain & Baterai",
      rows: [
        ["Berat", `${formatNumber(s.weightKg, 2)} kg`],
        ["Kapasitas baterai", `${formatNumber(s.batteryWh, 1)} Wh`],
        ["Sistem operasi", s.os],
      ],
    },
    { title: "Konektivitas", rows: [["Port", s.ports.join(" · ")]] },
  ] as { title: string; rows: [string, string][] }[];
}

function ReviewSection({ product }: { product: Product }) {
  const { reviews, addReview } = useStore();
  const own = useMemo(
    () =>
      reviews
        .filter((r) => r.productId === product.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reviews, product.id],
  );
  const [name, setName] = useState("");
  const [rating, setRating] = useState<Review["rating"]>(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  return (
    <div className="grid gap-10 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div>
        <p className={cn("text-5xl font-semibold tracking-tight", NUM)}>
          {product.rating > 0 ? formatNumber(product.rating, 1) : "–"}
        </p>
        <Stars value={product.rating} className="mt-2" />
        <p className={cn("mt-1 text-sm text-muted-foreground", NUM)}>{own.length} ulasan</p>
        <div className="mt-5 space-y-1.5">
          {([5, 4, 3, 2, 1] as const).map((n) => {
            const count = own.filter((r) => r.rating === n).length;
            const pct = own.length > 0 ? (count / own.length) * 100 : 0;
            return (
              <div
                key={n}
                className={cn("flex items-center gap-2 text-xs text-muted-foreground", NUM)}
              >
                <span className="w-3">{n}</span>
                <Star className="size-3 fill-current" />
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-foreground"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-5 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="min-w-0 space-y-8">
        <ul className="divide-y">
          {own.length === 0 && (
            <li className="py-4 text-sm text-muted-foreground">
              Belum ada ulasan. Jadilah yang pertama menulis ulasan untuk laptop ini.
            </li>
          )}
          {own.map((r) => (
            <li key={r.id} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-sm font-medium">{r.authorName}</span>
                {r.verified && (
                  <span className="inline-flex items-center gap-1 text-xs text-success">
                    <BadgeCheck className="size-3.5" /> Pembeli terverifikasi
                  </span>
                )}
                <span className={cn("text-xs text-muted-foreground", NUM)}>
                  {formatDate(r.createdAt)}
                </span>
              </div>
              <Stars value={r.rating} className="mt-1.5" />
              <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>
            </li>
          ))}
        </ul>

        <form
          className="space-y-3 rounded-2xl border bg-card p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            if (submitting) return;
            if (name.trim().length < 2 || comment.trim().length < 10) {
              setError("Isi nama dan ulasan minimal 10 karakter.");
              return;
            }
            setSubmitting(true);
            const ok = await addReview({
              productId: product.id,
              authorName: name.trim(),
              rating,
              comment: comment.trim(),
            });
            setSubmitting(false);
            if (ok) {
              setName("");
              setComment("");
              setRating(5);
              setError("");
            }
          }}
        >
          <h3 className="text-sm font-semibold">Tulis ulasan Anda</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rev-name">Nama</Label>
              <Input id="rev-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium">Penilaian</span>
              <div role="radiogroup" aria-label="Penilaian" className="flex h-9 items-center gap-1">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} bintang`}
                    onClick={() => setRating(n)}
                  >
                    <Star
                      className={cn(
                        "size-5",
                        n <= rating ? "fill-foreground text-foreground" : "text-border",
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rev-comment">Ulasan</Label>
            <Textarea
              id="rev-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Ceritakan pengalaman Anda memakai laptop ini"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <Button type="submit" variant="outline" disabled={submitting}>
            {submitting ? "Mengirim…" : "Kirim Ulasan"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    brandName,
    categoryName,
    getCategory,
    addToCart,
    toggleWishlist,
    toggleCompare,
    wishlist,
    compare,
  } = useStore();
  const product = products.find((p) => p.slug === slug && p.status === "published");
  const [variantSelection, setVariantSelection] = useState<{ slug: string; id: string } | null>(
    null,
  );
  const [imageSelection, setImageSelection] = useState<{ slug: string; index: number }>({
    slug,
    index: 0,
  });

  if (!product) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Laptop tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Produk ini mungkin sudah tidak dijual atau tautannya berubah.
        </p>
        <Button asChild className="mt-6">
          <Link href="/katalog">Kembali ke Katalog</Link>
        </Button>
      </div>
    );
  }

  const activeVariantId =
    variantSelection?.slug === slug ? variantSelection.id : defaultVariantId(product);
  const variant =
    product.variants.find((v) => v.id === activeVariantId) ?? product.variants[0];
  if (!variant) return null;

  const imageIndex = imageSelection.slug === slug ? imageSelection.index : 0;
  const category = getCategory(product.categoryId);
  const discount = discountPercent(variant.price, variant.originalPrice);
  const wished = wishlist.includes(product.id);
  const compared = compare.includes(product.id);
  const image = product.images[imageIndex] ?? product.images[0];
  const similar = [
    ...publishedProducts(products).filter(
      (p) => p.id !== product.id && p.categoryId === product.categoryId,
    ),
    ...publishedProducts(products).filter(
      (p) =>
        p.id !== product.id && p.categoryId !== product.categoryId && p.brandId === product.brandId,
    ),
  ].slice(0, 4);
  const add = () => addToCart(product.id, variant.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 pb-28 sm:px-6 lg:pb-8">
      <nav
        aria-label="Breadcrumb"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto whitespace-nowrap text-sm text-muted-foreground"
      >
        <Link href="/" className="hover:text-foreground">
          Beranda
        </Link>
        <ChevronRight className="size-3.5 shrink-0" />
        <Link href="/katalog" className="hover:text-foreground">
          Katalog
        </Link>
        {category && (
          <>
            <ChevronRight className="size-3.5 shrink-0" />
            <Link
              href={`/katalog?kategori=${encodeURIComponent(category.slug)}`}
              className="hover:text-foreground"
            >
              {category.name}
            </Link>
          </>
        )}
        <ChevronRight className="size-3.5 shrink-0" />
        <span className="text-foreground" aria-current="page">
          {product.name}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="min-w-0">
          <ProductImage
            src={image?.url}
            alt={image?.alt ?? product.name}
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="rounded-2xl border"
          />
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setImageSelection({ slug, index: i })}
                  aria-label={`Tampilkan foto ${i + 1}: ${img.alt}`}
                  aria-current={i === imageIndex}
                  className={cn(
                    "w-20 overflow-hidden rounded-lg border transition-opacity sm:w-24",
                    i === imageIndex
                      ? "border-highlight ring-2 ring-highlight/40"
                      : "opacity-70 hover:opacity-100",
                  )}
                >
                  <ProductImage src={img.url} alt="" sizes="96px" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{brandName(product.brandId)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 text-muted-foreground">{product.tagline}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Rating rating={product.rating} count={product.reviewCount} />
            <StockBadge stock={variant.stock} />
          </div>

          <div className="mt-6">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className={cn("text-3xl font-semibold tracking-tight", NUM)}>
                {formatRupiah(variant.price)}
              </p>
              {discount > 0 && variant.originalPrice && (
                <>
                  <p className={cn("text-muted-foreground line-through", NUM)}>
                    {formatRupiah(variant.originalPrice)}
                  </p>
                  <span
                    className={cn(
                      "rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground",
                      NUM,
                    )}
                  >
                    Hemat {discount}%
                  </span>
                </>
              )}
            </div>
            <p className={cn("mt-1 text-xs text-muted-foreground", NUM)}>SKU {variant.sku}</p>
          </div>

          <div className="mt-6">
            <p className="mb-2 text-sm font-medium">Varian RAM / SSD</p>
            <VariantSelector
              variants={product.variants}
              selectedId={variant.id}
              onSelect={(id) => setVariantSelection({ slug, id })}
            />
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <Button
              size="lg"
              className="min-w-0 flex-1"
              disabled={variant.stock <= 0}
              onClick={add}
            >
              <ShoppingBag />
              {variant.stock <= 0 ? "Stok Habis" : "Tambah ke Keranjang"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="px-4"
              aria-pressed={wished}
              onClick={() => toggleWishlist(product.id)}
            >
              <Heart className={cn(wished && "fill-current")} />
              <span className="max-sm:sr-only">{wished ? "Tersimpan" : "Favorit"}</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className={cn("px-4", compared && "border-highlight text-highlight")}
              aria-pressed={compared}
              onClick={() => toggleCompare(product.id)}
            >
              <GitCompareArrows />
              <span className="max-sm:sr-only">Bandingkan</span>
            </Button>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
            {product.description}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Kategori: {categoryName(product.categoryId)} · Garansi resmi 2 tahun · Asuransi
            pengiriman penuh
          </p>
        </div>
      </div>

      <Tabs defaultValue="spesifikasi" className="mt-14">
        <TabsList className="no-scrollbar h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          {[
            ["spesifikasi", "Spesifikasi Lengkap"],
            ["ulasan", `Ulasan (${product.reviewCount})`],
            ["tanya-jawab", "Tanya Jawab"],
          ].map(([value, label]) => (
            <TabsTrigger
              key={value}
              value={value ?? ""}
              className="rounded-none border-b-2 border-transparent px-4 py-3 text-muted-foreground shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="spesifikasi" className="mt-8">
          <div className="grid gap-6 md:grid-cols-2">
            {specGroups(product, variant).map((group) => (
              <section key={group.title} className="overflow-hidden rounded-2xl border bg-card">
                <h3 className="border-b px-5 py-3 text-sm font-semibold">{group.title}</h3>
                <table className="w-full text-sm">
                  <tbody>
                    {group.rows.map(([label, value]) => (
                      <tr key={label} className="border-b last:border-0">
                        <th
                          scope="row"
                          className="w-2/5 px-5 py-3 text-left align-top font-normal text-muted-foreground"
                        >
                          {label}
                        </th>
                        <td className={cn("px-5 py-3", NUM)}>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="ulasan" className="mt-8">
          <ReviewSection product={product} />
        </TabsContent>

        <TabsContent value="tanya-jawab" className="mt-8">
          {product.faqs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada tanya jawab untuk laptop ini.</p>
          ) : (
            <Accordion type="single" collapsible className="max-w-3xl">
              {product.faqs.map((f) => (
                <AccordionItem key={f.id} value={f.id}>
                  <AccordionTrigger className="text-left">{f.question}</AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">{f.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </TabsContent>
      </Tabs>

      {similar.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight">Laptop Serupa</h2>
          <div className="no-scrollbar -mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
            {similar.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                className="w-[270px] shrink-0 snap-start lg:w-auto"
              />
            ))}
          </div>
        </section>
      )}

      {/* Bar beli menempel di bawah pada layar kecil */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className={cn("truncate text-xs text-muted-foreground", NUM)}>{variant.label}</p>
            <p className={cn("truncate text-base font-semibold", NUM)}>
              {formatRupiah(variant.price)}
            </p>
          </div>
          <Button disabled={variant.stock <= 0} onClick={add} className="shrink-0">
            <ShoppingBag />
            {variant.stock <= 0 ? "Stok Habis" : "+ Keranjang"}
          </Button>
        </div>
      </div>
    </div>
  );
}
