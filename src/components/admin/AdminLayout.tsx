"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Database,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquareText,
  Package,
  ReceiptText,
  Tags,
  UserCog,
} from "lucide-react";

import { FlaptopWordmark } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Button } from "@/components/ui/button";
import { NUM } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { OrderStatus, PublishStatus } from "@/types/cms";

const NAV = [
  { href: "/panel-flaptop", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/panel-flaptop/produk", label: "Produk", icon: Package, exact: false },
  { href: "/panel-flaptop/taksonomi", label: "Merek & Kategori", icon: Tags, exact: false },
  { href: "/panel-flaptop/pesanan", label: "Pesanan", icon: ReceiptText, exact: false },
  { href: "/panel-flaptop/ulasan", label: "Ulasan", icon: MessageSquareText, exact: false },
  { href: "/panel-flaptop/konten", label: "Konten & Promo", icon: Megaphone, exact: false },
  { href: "/panel-flaptop/akun", label: "Akun Admin", icon: UserCog, exact: false },
  { href: "/panel-flaptop/data", label: "Data & Export", icon: Database, exact: false },
] as const;

export function AdminLayout({
  children,
  userEmail,
}: {
  children: ReactNode;
  userEmail?: string | null;
}) {
  const pathname = usePathname() ?? "";
  const [loggingOut, setLoggingOut] = useState(false);

  const isActive = (href: string, exact: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/users/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.assign("/panel-flaptop/login");
    }
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="hidden border-r bg-card lg:block">
        <div className="sticky top-0 flex h-screen flex-col p-4">
          <div className="flex items-center gap-2 px-2 py-2">
            <Link
              href="/panel-flaptop"
              aria-label="FLAPTOP Admin"
              className="inline-flex items-center gap-2"
            >
              <FlaptopWordmark className="text-[20px]" />
              <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                Admin
              </span>
            </Link>
          </div>
          <nav className="mt-6 flex flex-col gap-0.5" aria-label="Navigasi admin">
            <p className="px-2 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Koleksi
            </p>
            {NAV.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                    active && "bg-accent font-medium text-foreground",
                  )}
                >
                  <item.icon className="size-4" strokeWidth={1.75} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-1.5 border-t pt-4">
            {userEmail && (
              <p className="truncate px-2 pb-1 text-[11px] text-muted-foreground" title={userEmail}>
                {userEmail}
              </p>
            )}
            <Link
              href="/cms"
              className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <span>Database Lanjutan (CMS)</span>
              <ExternalLink className="size-3.5 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-50"
            >
              <LogOut className="size-3.5 shrink-0" />
              <span>{loggingOut ? "Keluar…" : "Logout"}</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-2 px-4 sm:px-8">
            <Link
              href="/panel-flaptop"
              aria-label="FLAPTOP Admin"
              className="inline-flex items-center gap-2 lg:hidden"
            >
              <FlaptopWordmark className="text-[19px]" />
              <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                Admin
              </span>
            </Link>
            <span className="hidden text-sm text-muted-foreground lg:block">Panel Admin</span>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Logout"
                title="Logout"
                disabled={loggingOut}
                onClick={() => void handleLogout()}
              >
                <LogOut className="size-4" />
              </Button>
              <Button variant="outline" size="sm" asChild>
                <Link href="/">
                  <ArrowLeft /> Kembali ke Toko
                </Link>
              </Button>
            </div>
          </div>
          <nav
            className="no-scrollbar flex gap-1 overflow-x-auto border-t px-3 py-2 lg:hidden"
            aria-label="Navigasi admin seluler"
          >
            {NAV.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs text-muted-foreground",
                    active && "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  <item.icon className="size-3.5" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/cms"
              className="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs text-muted-foreground"
            >
              <ExternalLink className="size-3.5" />
              Database Lanjutan (CMS)
            </Link>
          </nav>
        </header>
        <main className="px-4 py-8 sm:px-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {children && <div className="flex shrink-0 flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** Pembungkus tabel dengan scroll horizontal di layar kecil. */
export function TableWrap({ children, minWidth = 720 }: { children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}
export const th = "px-4 py-3 text-left text-xs font-medium text-muted-foreground whitespace-nowrap";
export const td = "px-4 py-3 align-middle";

export function PublishPill({ status }: { status: PublishStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium">
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "published" ? "bg-success" : "bg-muted-foreground",
        )}
      />
      {status === "published" ? "Published" : "Draft"}
    </span>
  );
}

const ORDER_DOT: Record<OrderStatus, string> = {
  pending: "bg-warning",
  processing: "bg-highlight",
  shipped: "bg-foreground",
  completed: "bg-success",
  cancelled: "bg-destructive",
};
export function OrderPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium",
        NUM,
      )}
    >
      <span className={cn("size-1.5 rounded-full", ORDER_DOT[status])} />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
