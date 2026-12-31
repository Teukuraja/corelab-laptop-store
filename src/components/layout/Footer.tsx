"use client";

import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";

import { Logo } from "@/components/layout/Navbar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useStore } from "@/context/StoreContext";

function buildWhatsAppHref(number: string, message: string): string | null {
  const digits = number.replace(/[^\d]/g, "");
  if (!digits) return null;
  const text = message.trim();
  return text ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}` : `https://wa.me/${digits}`;
}

export function Footer() {
  const { siteSettings, categories, resetData } = useStore();
  const brandName = siteSettings.brandName || "FLAPTOP";
  const waHref = buildWhatsAppHref(siteSettings.whatsappNumber, siteSettings.whatsappMessage);
  const socials = [
    { label: "Instagram", href: siteSettings.socialInstagram },
    { label: "TikTok", href: siteSettings.socialTiktok },
    { label: "Tokopedia", href: siteSettings.socialTokopedia },
    { label: "Shopee", href: siteSettings.socialShopee },
  ].filter((s) => s.href.trim().length > 0);

  return (
    <footer className="mt-20 border-t bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            {siteSettings.footerDescription ||
              siteSettings.tagline ||
              "Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis sebelum membeli."}
          </p>
          {(siteSettings.storeAddress ||
            siteSettings.operatingHours ||
            siteSettings.businessEmail ||
            waHref) && (
            <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
              {siteSettings.storeAddress && (
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" />
                  <span>{siteSettings.storeAddress}</span>
                </li>
              )}
              {siteSettings.operatingHours && (
                <li className="flex items-center gap-2">
                  <Clock className="size-3.5 shrink-0" />
                  <span>{siteSettings.operatingHours}</span>
                </li>
              )}
              {siteSettings.businessEmail && (
                <li className="flex items-center gap-2">
                  <Mail className="size-3.5 shrink-0" />
                  <a
                    href={`mailto:${siteSettings.businessEmail}`}
                    className="hover:text-foreground"
                  >
                    {siteSettings.businessEmail}
                  </a>
                </li>
              )}
              {waHref && (
                <li className="flex items-center gap-2">
                  <MessageCircle className="size-3.5 shrink-0" />
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-foreground"
                  >
                    WhatsApp Admin
                  </a>
                </li>
              )}
            </ul>
          )}
          {socials.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-md border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h2 className="text-sm font-semibold">Belanja</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/katalog" className="hover:text-foreground">
                Semua Laptop
              </Link>
            </li>
            {categories.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link
                  href={`/katalog?kategori=${encodeURIComponent(c.slug)}`}
                  className="hover:text-foreground"
                >
                  Laptop {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Bantuan</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <Link href="/lacak-pesanan" className="hover:text-foreground">
                Lacak Pesanan
              </Link>
            </li>
            <li>
              <Link href="/bandingkan" className="hover:text-foreground">
                Bandingkan Laptop
              </Link>
            </li>
            <li>
              <Link href="/favorit" className="hover:text-foreground">
                Favorit Saya
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Jaminan {brandName}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {siteSettings.trustItems.map((t) => (
              <li key={t.id}>{t.title}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            {siteSettings.footerCopyright ||
              `© 2026 ${brandName}. Toko laptop terkurasi dengan garansi resmi.`}
          </p>
          <AlertDialog>
            <AlertDialogTrigger className="cursor-pointer text-left underline underline-offset-4 hover:text-foreground">
              Reset data demo
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset semua data demo?</AlertDialogTitle>
                <AlertDialogDescription>
                  Produk, pesanan, kupon, keranjang, dan favorit akan kembali ke kondisi awal di
                  database. Tindakan ini tidak bisa dibatalkan.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={() => void resetData()}>
                  Ya, reset data
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </footer>
  );
}
