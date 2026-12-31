"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, GitCompareArrows, Headset, ShieldCheck, Sparkles, Truck } from "lucide-react";

import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductImage } from "@/components/storefront/ProductImage";
import { QuizModal } from "@/components/storefront/QuizModal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, publishedProducts, startingPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const TRUST_ICONS = [ShieldCheck, Truck, Headset];
const pill =
  "shrink-0 rounded-full border px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground";

export function HomePage() {
  const { siteSettings, products, categories, getProduct, brandName } = useStore();
  const [quizOpen, setQuizOpen] = useState(false);

  const published = publishedProducts(products);
  const featured = published.filter((p) => p.isFeatured).slice(0, 4);
  const fresh = published
    .filter((p) => p.isNew)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const heroCandidate = getProduct(siteSettings.heroProductId);
  const hero = heroCandidate?.status === "published" ? heroCandidate : (featured[0] ?? published[0]);
  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 py-12 md:grid-cols-2 md:py-20">
        <div>
          {siteSettings.heroBadge && (
            <span className="inline-flex rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
              {siteSettings.heroBadge}
            </span>
          )}
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl">
            {siteSettings.heroHeadline}
          </h1>
          <p className="mt-5 max-w-lg text-base text-muted-foreground sm:text-lg">
            {siteSettings.heroSubheadline}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/katalog">
                {siteSettings.heroCtaLabel || "Lihat Katalog"} <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" onClick={() => setQuizOpen(true)}>
              <Sparkles /> Panduan Pilih Laptop
            </Button>
          </div>
        </div>

        {hero && (
          <Link
            href={`/produk/${hero.slug}`}
            className="group block overflow-hidden rounded-3xl border bg-card transition-colors hover:bg-accent/60"
          >
            <ProductImage
              src={hero.images[0]?.url}
              alt={hero.images[0]?.alt ?? hero.name}
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
            />
            <div className="flex items-end justify-between gap-4 p-5">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">{brandName(hero.brandId)}</p>
                <p className="truncate text-lg font-semibold tracking-tight">{hero.name}</p>
                <p className="truncate text-sm text-muted-foreground">{hero.tagline}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-muted-foreground">Mulai dari</p>
                <p className={cn("font-semibold", NUM)}>{formatRupiah(startingPrice(hero))}</p>
              </div>
            </div>
          </Link>
        )}
      </section>

      {/* Kategori */}
      <nav
        aria-label="Kategori laptop"
        className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      >
        <Link href="/katalog" className={pill}>
          Semua
        </Link>
        {sortedCategories.map((c) => (
          <Link
            key={c.id}
            href={`/katalog?kategori=${encodeURIComponent(c.slug)}`}
            className={pill}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {/* Kuis */}
      <section className="mt-10 flex flex-col gap-4 rounded-2xl border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Bingung mulai dari mana?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Jawab 3 pertanyaan singkat dan dapatkan rekomendasi laptop yang paling cocok.
          </p>
        </div>
        <Button variant="outline" className="shrink-0" onClick={() => setQuizOpen(true)}>
          Mulai Panduan Pilih Laptop
        </Button>
      </section>

      {/* Unggulan */}
      <section className="mt-16">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pilihan Unggulan</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Dikurasi tim {siteSettings.brandName || "FLAPTOP"} untuk nilai terbaik di kelasnya.
            </p>
          </div>
          <Link
            href="/katalog"
            className="hidden shrink-0 text-sm text-muted-foreground hover:text-foreground sm:block"
          >
            Lihat semua
          </Link>
        </div>
        {featured.length === 0 ? (
          <p className="mt-6 rounded-2xl border p-8 text-center text-sm text-muted-foreground">
            Belum ada produk unggulan. Tandai produk sebagai unggulan dari Panel Admin.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {siteSettings.promoStrip && (
        <p className="mt-10 rounded-xl border border-dashed px-4 py-3 text-center text-sm text-muted-foreground">
          {siteSettings.promoStrip}
        </p>
      )}

      {/* Rilis terbaru */}
      {fresh.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Rilis Terbaru</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Baru mendarat di gudang kami bulan ini.
          </p>
          <div className="no-scrollbar -mx-4 mt-6 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {fresh.map((p) => (
              <ProductCard key={p.id} product={p} className="w-[280px] shrink-0 snap-start" />
            ))}
          </div>
        </section>
      )}

      {/* Bandingkan */}
      <section className="mt-16 flex flex-col gap-5 rounded-3xl border bg-card p-8 sm:flex-row sm:items-center sm:justify-between sm:p-10">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight">
            Masih menimbang dua atau tiga pilihan?
          </h2>
          <p className="mt-2 text-muted-foreground">
            Sandingkan hingga tiga laptop dan lihat langsung mana yang unggul di harga, bobot, RAM,
            storage, dan refresh rate.
          </p>
        </div>
        <Button size="lg" asChild className="shrink-0">
          <Link href="/bandingkan">
            <GitCompareArrows /> Bandingkan Laptop
          </Link>
        </Button>
      </section>

      {/* Trust */}
      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {siteSettings.trustItems.map((t, i) => {
          const Icon = TRUST_ICONS[i % TRUST_ICONS.length] ?? ShieldCheck;
          return (
            <div key={t.id} className="rounded-2xl border bg-card p-5">
              <Icon className="size-5" strokeWidth={1.5} />
              <h3 className="mt-3 text-sm font-semibold">{t.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
            </div>
          );
        })}
      </section>

      {/* FAQ Toko */}
      {siteSettings.storeFaqs.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pertanyaan Umum</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Informasi seputar garansi, pengiriman, dan layanan di {siteSettings.brandName || "FLAPTOP"}.
          </p>
          <div className="mt-6 rounded-2xl border bg-card px-5">
            <Accordion type="single" collapsible>
              {siteSettings.storeFaqs.map((faq) => (
                <AccordionItem key={faq.id} value={faq.id}>
                  <AccordionTrigger className="text-left text-sm font-medium">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      )}

      <QuizModal open={quizOpen} onOpenChange={setQuizOpen} />
    </div>
  );
}
