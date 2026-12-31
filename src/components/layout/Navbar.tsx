"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GitCompareArrows, Heart, Menu, Search, ShoppingBag } from "lucide-react";

import { CommandPalette } from "@/components/layout/CommandPalette";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useStore } from "@/context/StoreContext";
import { NUM } from "@/lib/format";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Beranda", exact: true },
  { href: "/katalog", label: "Katalog", exact: false },
  { href: "/bandingkan", label: "Bandingkan", exact: false },
  { href: "/lacak-pesanan", label: "Lacak Pesanan", exact: false },
] as const;

function Count({ value }: { value: number }) {
  if (value <= 0) return null;
  return (
    <span
      className={cn(
        "absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground",
        NUM,
      )}
    >
      {value}
    </span>
  );
}

export { Logo };

export function Navbar() {
  const { siteSettings, wishlist, compare, cartCount, setCartOpen } = useStore();
  const pathname = usePathname() ?? "";
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {siteSettings.announcementActive && siteSettings.announcementText && (
        <div className="border-b bg-card px-4 py-2 text-center text-xs text-muted-foreground">
          {siteSettings.announcementText}
        </div>
      )}
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Logo className="mr-4" />
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
            {LINKS.map((l) => {
              const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                    active && "font-medium text-foreground",
                  )}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="mr-1 hidden h-9 w-56 items-center gap-2 rounded-md border bg-card px-3 text-sm text-muted-foreground transition-colors hover:bg-accent md:flex"
            >
              <Search className="size-4" />
              <span className="flex-1 text-left">Cari laptop…</span>
              <kbd className="rounded border px-1.5 text-[10px] font-medium">Ctrl K</kbd>
            </button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Cari laptop"
              onClick={() => setSearchOpen(true)}
            >
              <Search />
            </Button>
            <ThemeToggle />
            <Button variant="ghost" size="icon" asChild className="relative hidden sm:inline-flex">
              <Link href="/favorit" aria-label={`Favorit, ${wishlist.length} produk`}>
                <Heart />
                <Count value={wishlist.length} />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" asChild className="relative hidden sm:inline-flex">
              <Link href="/bandingkan" aria-label={`Bandingkan, ${compare.length} laptop`}>
                <GitCompareArrows />
                <Count value={compare.length} />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Keranjang, ${cartCount} barang`}
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag />
              <Count value={cartCount} />
            </Button>
            <Link
              href="/panel-flaptop"
              className="ml-1.5 hidden h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground shadow-xs transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring dark:border-white/12 dark:hover:border-white/20 lg:inline-flex"
            >
              Login Admin
            </Link>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Buka menu">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72 bg-card">
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription className="sr-only">Navigasi CoreLab</SheetDescription>
                <nav className="mt-4 flex flex-col" aria-label="Navigasi seluler">
                  {LINKS.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      onClick={() => setMenuOpen(false)}
                      className="border-b py-3 text-sm"
                    >
                      {l.label}
                    </Link>
                  ))}
                  <Link
                    href="/favorit"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center justify-between border-b py-3 text-sm"
                  >
                    Favorit <span className={cn("text-muted-foreground", NUM)}>{wishlist.length}</span>
                  </Link>
                  <div className="mt-4 pt-2">
                    <Link
                      href="/panel-flaptop"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-10 w-full shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent dark:border-white/12 dark:hover:border-white/20"
                    >
                      Login Admin
                    </Link>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
