"use client";

import Link from "next/link";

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

export function Footer() {
  const { siteSettings, categories, resetData } = useStore();
  return (
    <footer className="mt-20 border-t bg-card">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            Toko laptop terkurasi dengan spesifikasi jujur, garansi resmi, dan konsultasi gratis
            sebelum membeli.
          </p>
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
            <li>
              <Link href="/admin" className="hover:text-foreground">
                Admin CMS
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Jaminan CoreLab</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {siteSettings.trustItems.map((t) => (
              <li key={t.id}>{t.title}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© 2026 CoreLab. Toko demo, pembayaran dan pengiriman hanya simulasi.</p>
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
