"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { Toaster } from "@/components/ui/sonner";
import type { CmsDataSnapshot } from "@/lib/cms-mapper";
import { buildExportPayload, evaluateCoupon, type CouponResult } from "@/lib/format";
import { MAX_COMPARE, ORDER_STATUS_LABEL } from "@/lib/store-config";
import type {
  Brand,
  CartItem,
  Category,
  CmsExportPayload,
  Coupon,
  Order,
  OrderStatus,
  Product,
  ProductVariant,
  Review,
  SiteSettings,
  ThemeMode,
} from "@/types/cms";

const CLIENT_STORAGE_KEY = "flaptop:client:v1";
export const THEME_KEY = "flaptop:theme";

interface ClientState {
  cart: CartItem[];
  wishlist: string[];
  compare: string[];
  couponCode: string | null;
}

interface BrowserSnapshot {
  client: ClientState;
  theme: ThemeMode;
  hydrated: boolean;
}

const EMPTY_CLIENT_STATE: ClientState = {
  cart: [],
  wishlist: [],
  compare: [],
  couponCode: null,
};

const SERVER_BROWSER_SNAPSHOT: BrowserSnapshot = {
  client: EMPTY_CLIENT_STATE,
  theme: "dark",
  hydrated: false,
};

function readClientStorage(): ClientState {
  try {
    const raw = window.localStorage.getItem(CLIENT_STORAGE_KEY);
    if (!raw) return EMPTY_CLIENT_STATE;
    const parsed = JSON.parse(raw) as Partial<ClientState>;
    return {
      cart: Array.isArray(parsed.cart) ? parsed.cart : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      compare: Array.isArray(parsed.compare) ? parsed.compare.slice(0, MAX_COMPARE) : [],
      couponCode: typeof parsed.couponCode === "string" ? parsed.couponCode : null,
    };
  } catch {
    return EMPTY_CLIENT_STATE;
  }
}

function readThemeStorage(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

let browserSnapshot: BrowserSnapshot = SERVER_BROWSER_SNAPSHOT;
let browserInitialized = false;
const browserListeners = new Set<() => void>();

function emitBrowserChange() {
  browserListeners.forEach((l) => l());
}

function ensureBrowserLoaded() {
  if (browserInitialized || typeof window === "undefined") return;
  browserInitialized = true;
  const theme = readThemeStorage();
  document.documentElement.classList.toggle("dark", theme === "dark");
  browserSnapshot = {
    client: readClientStorage(),
    theme,
    hydrated: true,
  };
}

function subscribeBrowser(listener: () => void) {
  browserListeners.add(listener);
  if (typeof window !== "undefined") {
    const wasInit = browserInitialized;
    ensureBrowserLoaded();
    if (!wasInit) {
      queueMicrotask(emitBrowserChange);
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === CLIENT_STORAGE_KEY) {
        browserSnapshot = { ...browserSnapshot, client: readClientStorage() };
        emitBrowserChange();
      }
      if (event.key === THEME_KEY && (event.newValue === "light" || event.newValue === "dark")) {
        document.documentElement.classList.toggle("dark", event.newValue === "dark");
        browserSnapshot = { ...browserSnapshot, theme: event.newValue };
        emitBrowserChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      browserListeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    browserListeners.delete(listener);
  };
}

function getBrowserSnapshot(): BrowserSnapshot {
  return browserSnapshot;
}

function getServerBrowserSnapshot(): BrowserSnapshot {
  return SERVER_BROWSER_SNAPSHOT;
}

function commitClientState(updater: (prev: ClientState) => ClientState) {
  ensureBrowserLoaded();
  const next = updater(browserSnapshot.client);
  browserSnapshot = { ...browserSnapshot, client: next, hydrated: true };
  try {
    window.localStorage.setItem(CLIENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    toast.error("Penyimpanan browser penuh. Perubahan keranjang/favorit tidak tersimpan.");
  }
  emitBrowserChange();
}

function commitThemeToggle() {
  ensureBrowserLoaded();
  const next: ThemeMode = browserSnapshot.theme === "dark" ? "light" : "dark";
  browserSnapshot = { ...browserSnapshot, theme: next, hydrated: true };
  document.documentElement.classList.toggle("dark", next === "dark");
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch {
    // Abaikan jika storage penuh
  }
  emitBrowserChange();
  toast(next === "dark" ? "Mode gelap aktif" : "Mode terang aktif");
}

export interface CartLine {
  item: CartItem;
  product: Product;
  variant: ProductVariant;
  lineTotal: number;
}

export interface CheckoutInput {
  customer: Order["customer"];
  courier: { courier: string; service: string; cost: number };
  paymentMethod: string;
}

export interface UploadedMediaResult {
  id: string;
  url: string;
  alt: string;
  filename: string;
}

export interface StoreContextValue extends CmsDataSnapshot, ClientState {
  hydrated: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;

  getProduct: (id: string) => Product | undefined;
  getBrand: (id: string) => Brand | undefined;
  getCategory: (id: string) => Category | undefined;
  brandName: (id: string) => string;
  categoryName: (id: string) => string;

  cartLines: CartLine[];
  cartCount: number;
  subtotal: number;
  couponResult: CouponResult | null;
  discount: number;

  addToCart: (productId: string, variantId: string, quantity?: number) => boolean;
  setCartQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
  placeOrder: (input: CheckoutInput, onError?: (message: string) => void) => Promise<Order | null>;
  lookupOrder: (code: string) => Promise<Order | null>;
  refreshAdminSnapshot: () => Promise<boolean>;

  toggleWishlist: (productId: string) => void;
  toggleCompare: (productId: string) => void;
  setCompareSlot: (index: number, productId: string | null) => void;
  clearCompare: () => void;

  addReview: (
    input: Pick<Review, "productId" | "authorName" | "rating" | "comment">,
  ) => Promise<boolean>;
  toggleReviewVerified: (id: string, verified: boolean) => Promise<boolean>;
  deleteReview: (id: string) => Promise<boolean>;

  uploadMedia: (file: File, alt?: string) => Promise<UploadedMediaResult | null>;
  saveProduct: (product: Product) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  duplicateProduct: (id: string) => Promise<boolean>;
  patchProduct: (
    id: string,
    patch: Partial<Pick<Product, "isFeatured" | "isNew" | "status">>,
  ) => Promise<boolean>;
  saveBrand: (input: { id?: string; name: string; description?: string }) => Promise<boolean>;
  deleteBrand: (id: string) => Promise<boolean>;
  saveCategory: (input: { id?: string; name: string; description?: string }) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  updateOrderStatus: (id: string, status: OrderStatus, trackingNumber?: string) => Promise<boolean>;
  updateSiteSettings: (patch: Partial<SiteSettings>) => Promise<boolean>;
  saveCoupon: (
    coupon: Omit<Coupon, "id" | "createdAt" | "updatedAt"> & { id?: string },
  ) => Promise<boolean>;
  deleteCoupon: (id: string) => Promise<boolean>;

  exportData: () => Promise<CmsExportPayload | null>;
  importData: (payload: unknown) => Promise<{ ok: boolean; errors?: string[]; warnings?: string[] }>;
  resetData: () => Promise<boolean>;

  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  checkoutOpen: boolean;
  setCheckoutOpen: (open: boolean) => void;
  quickViewId: string | null;
  setQuickViewId: (id: string | null) => void;
}

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  initialData,
  children,
}: {
  initialData: CmsDataSnapshot;
  children: ReactNode;
}) {
  const router = useRouter();
  const [cmsOverride, setCmsOverride] = useState<{
    base: CmsDataSnapshot;
    data: CmsDataSnapshot;
  } | null>(null);

  const cms = cmsOverride && cmsOverride.base === initialData ? cmsOverride.data : initialData;

  const setCms = useCallback(
    (updater: (prev: CmsDataSnapshot) => CmsDataSnapshot) => {
      setCmsOverride((prev) => {
        const current = prev && prev.base === initialData ? prev.data : initialData;
        return { base: initialData, data: updater(current) };
      });
    },
    [initialData],
  );

  const { client, theme, hydrated } = useSyncExternalStore(
    subscribeBrowser,
    getBrowserSnapshot,
    getServerBrowserSnapshot,
  );

  useEffect(() => {
    ensureBrowserLoaded();
    emitBrowserChange();
  }, []);

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [quickViewId, setQuickViewId] = useState<string | null>(null);

  const toggleTheme = useCallback(() => {
    commitThemeToggle();
  }, []);

  const derived = useMemo(() => {
    const productMap = new Map(cms.products.map((p) => [p.id, p]));
    const brandMap = new Map(cms.brands.map((b) => [b.id, b]));
    const categoryMap = new Map(cms.categories.map((c) => [c.id, c]));

    const cartLines: CartLine[] = client.cart.flatMap((item) => {
      const product = productMap.get(item.productId);
      const variant = product?.variants.find((v) => v.id === item.variantId);
      if (!product || !variant || product.status !== "published") return [];
      return [{ item, product, variant, lineTotal: variant.price * item.quantity }];
    });
    const subtotal = cartLines.reduce((sum, l) => sum + l.lineTotal, 0);
    const couponResult = client.couponCode
      ? evaluateCoupon(client.couponCode, cms.coupons, subtotal)
      : null;

    return {
      cartLines,
      cartCount: cartLines.reduce((sum, l) => sum + l.item.quantity, 0),
      subtotal,
      couponResult,
      discount: couponResult?.ok ? couponResult.discount : 0,
      getProduct: (id: string) => productMap.get(id),
      getBrand: (id: string) => brandMap.get(id),
      getCategory: (id: string) => categoryMap.get(id),
      brandName: (id: string) => brandMap.get(id)?.name ?? "Tanpa merek",
      categoryName: (id: string) => categoryMap.get(id)?.name ?? "Tanpa kategori",
    };
  }, [cms, client.cart, client.couponCode]);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity = 1): boolean => {
      const product = cms.products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      if (!product || !variant || product.status !== "published") {
        toast.error("Produk tidak tersedia.");
        return false;
      }
      if (variant.stock <= 0) {
        toast.error(`Stok ${product.name} ${variant.label} sedang habis.`);
        return false;
      }
      const existing = client.cart.find(
        (i) => i.productId === productId && i.variantId === variantId,
      );
      const current = existing?.quantity ?? 0;
      const target = Math.min(variant.stock, current + quantity);
      if (target === current) {
        toast.error(`Jumlah maksimal tercapai. Stok tersisa ${variant.stock} unit.`);
        return false;
      }
      commitClientState((prev) => {
        const found = prev.cart.find(
          (i) => i.productId === productId && i.variantId === variantId,
        );
        const cart = found
          ? prev.cart.map((i) =>
              i.productId === productId && i.variantId === variantId
                ? { ...i, quantity: Math.min(variant.stock, i.quantity + quantity) }
                : i,
            )
          : [...prev.cart, { productId, variantId, quantity: target }];
        return { ...prev, cart };
      });
      toast.success(`${product.name} (${variant.label}) masuk keranjang.`, {
        action: { label: "Lihat", onClick: () => setCartOpen(true) },
      });
      return true;
    },
    [cms.products, client.cart],
  );

  const setCartQuantity = useCallback(
    (productId: string, variantId: string, quantity: number) => {
      const product = cms.products.find((p) => p.id === productId);
      const variant = product?.variants.find((v) => v.id === variantId);
      const max = variant?.stock ?? 0;
      if (quantity > max) toast.error(`Stok tersisa ${max} unit.`);
      if (max <= 0) return;
      const clamped = Math.max(1, Math.min(max, Math.floor(quantity)));
      commitClientState((prev) => ({
        ...prev,
        cart: prev.cart.map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: clamped }
            : i,
        ),
      }));
    },
    [cms.products],
  );

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    commitClientState((prev) => ({
      ...prev,
      cart: prev.cart.filter((i) => !(i.productId === productId && i.variantId === variantId)),
    }));
    toast("Produk dihapus dari keranjang.");
  }, []);

  const applyCoupon = useCallback(
    (code: string): boolean => {
      const result = evaluateCoupon(code, cms.coupons, derived.subtotal);
      if (!result.ok || !result.coupon) {
        toast.error(result.message);
        return false;
      }
      commitClientState((prev) => ({ ...prev, couponCode: result.coupon!.code }));
      toast.success(result.message);
      return true;
    },
    [cms.coupons, derived.subtotal],
  );

  const removeCoupon = useCallback(() => {
    commitClientState((prev) => ({ ...prev, couponCode: null }));
    toast("Kode promo dilepas.");
  }, []);

  const placeOrder = useCallback(
    async (input: CheckoutInput, onError?: (message: string) => void): Promise<Order | null> => {
      if (derived.cartLines.length === 0) {
        const msg = "Keranjang masih kosong.";
        toast.error(msg);
        onError?.(msg);
        return null;
      }
      try {
        const res = await fetch("/api/store/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            customer: input.customer,
            courier: input.courier,
            paymentMethod: input.paymentMethod,
            couponCode: client.couponCode,
            items: derived.cartLines.map((l) => l.item),
          }),
        });
        if (!res.ok) {
          const msg = await readErrorMessage(res, "Gagal membuat pesanan.");
          toast.error(msg);
          onError?.(msg);
          return null;
        }
        const data = (await res.json()) as { order: Order; snapshot?: CmsDataSnapshot };
        if (data.snapshot) {
          setCms((prev) => ({ ...data.snapshot!, orders: [data.order, ...prev.orders] }));
        } else {
          setCms((prev) => ({ ...prev, orders: [data.order, ...prev.orders] }));
        }
        commitClientState((prev) => ({ ...prev, cart: [], couponCode: null }));
        toast.success(`Pesanan ${data.order.orderCode} berhasil dibuat.`);
        router.refresh();
        return data.order;
      } catch {
        const msg = "Gagal terhubung ke server. Periksa koneksi Anda lalu coba lagi.";
        toast.error(msg);
        onError?.(msg);
        return null;
      }
    },
    [client.couponCode, derived.cartLines, router, setCms],
  );

  const lookupOrder = useCallback(async (code: string): Promise<Order | null> => {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    try {
      const res = await fetch(`/api/store/orders/${encodeURIComponent(clean)}?_t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { order: Order };
      return data.order ?? null;
    } catch {
      return null;
    }
  }, []);

  const refreshAdminSnapshot = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(`/api/admin/snapshot?_t=${Date.now()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) return false;
      const snapshot = (await res.json()) as CmsDataSnapshot;
      setCms(() => snapshot);
      return true;
    } catch {
      return false;
    }
  }, [setCms]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const exists = client.wishlist.includes(productId);
      commitClientState((prev) => ({
        ...prev,
        wishlist: prev.wishlist.includes(productId)
          ? prev.wishlist.filter((id) => id !== productId)
          : [...prev.wishlist, productId],
      }));
      toast(exists ? "Dihapus dari Favorit." : "Disimpan ke Favorit.");
    },
    [client.wishlist],
  );

  const toggleCompare = useCallback(
    (productId: string) => {
      if (client.compare.includes(productId)) {
        commitClientState((prev) => ({
          ...prev,
          compare: prev.compare.filter((id) => id !== productId),
        }));
        toast("Dihapus dari daftar banding.");
        return;
      }
      if (client.compare.length >= MAX_COMPARE) {
        toast.error(`Maksimal ${MAX_COMPARE} laptop untuk dibandingkan. Hapus salah satu dulu.`);
        return;
      }
      commitClientState((prev) => ({ ...prev, compare: [...prev.compare, productId] }));
      toast.success("Ditambahkan ke daftar banding.");
    },
    [client.compare],
  );

  const setCompareSlot = useCallback((index: number, productId: string | null) => {
    commitClientState((prev) => {
      const next = [...prev.compare];
      if (productId === null) next.splice(index, 1);
      else if (next.includes(productId)) return prev;
      else if (index < next.length) next[index] = productId;
      else next.push(productId);
      return { ...prev, compare: next.slice(0, MAX_COMPARE) };
    });
  }, []);

  const clearCompare = useCallback(() => {
    commitClientState((prev) => ({ ...prev, compare: [] }));
    toast("Daftar banding dikosongkan.");
  }, []);

  const addReview = useCallback(
    async (
      input: Pick<Review, "productId" | "authorName" | "rating" | "comment">,
    ): Promise<boolean> => {
      try {
        const res = await fetch("/api/store/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal mengirim ulasan."));
          return false;
        }
        const data = (await res.json()) as { review: Review; product: Product };
        setCms((prev) => ({
          ...prev,
          reviews: [data.review, ...prev.reviews],
          products: prev.products.map((p) => (p.id === data.product.id ? data.product : p)),
        }));
        toast.success("Terima kasih, ulasan Anda sudah tampil.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal mengirim ulasan.");
        return false;
      }
    },
    [router, setCms],
  );

  const toggleReviewVerified = useCallback(
    async (id: string, verified: boolean): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verified }),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal memperbarui status ulasan."));
          return false;
        }
        const data = (await res.json()) as { review: Review };
        setCms((prev) => ({
          ...prev,
          reviews: prev.reviews.map((r) => (r.id === id ? data.review : r)),
        }));
        toast.success(
          verified ? "Ulasan ditandai terverifikasi." : "Tanda verifikasi ulasan dilepas.",
        );
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal memperbarui ulasan.");
        return false;
      }
    },
    [router, setCms],
  );

  const deleteReview = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menghapus ulasan."));
          return false;
        }
        const data = (await res.json()) as { products?: Product[] };
        setCms((prev) => ({
          ...prev,
          reviews: prev.reviews.filter((r) => r.id !== id),
          ...(data.products ? { products: data.products } : {}),
        }));
        toast("Ulasan dihapus dan rating produk diperbarui.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menghapus ulasan.");
        return false;
      }
    },
    [router, setCms],
  );

  const uploadMedia = useCallback(
    async (file: File, alt?: string): Promise<UploadedMediaResult | null> => {
      try {
        const fd = new FormData();
        fd.append("file", file);
        if (alt?.trim()) fd.append("alt", alt.trim());
        const res = await fetch("/api/admin/media", { method: "POST", body: fd });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal mengunggah foto ke Vercel Blob."));
          return null;
        }
        const data = (await res.json()) as { media: UploadedMediaResult };
        toast.success("Foto berhasil diunggah ke Vercel Blob.");
        return data.media;
      } catch {
        toast.error("Gagal mengunggah foto.");
        return null;
      }
    },
    [],
  );

  const saveProduct = useCallback(
    async (product: Product): Promise<boolean> => {
      const exists = cms.products.some((p) => p.id === product.id);
      try {
        const res = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(product),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menyimpan produk."));
          return false;
        }
        const data = (await res.json()) as { product: Product };
        setCms((prev) => ({
          ...prev,
          products: exists
            ? prev.products.map((p) => (p.id === data.product.id ? data.product : p))
            : [data.product, ...prev.products],
        }));
        toast.success(
          exists ? `${data.product.name} diperbarui.` : `${data.product.name} ditambahkan ke katalog.`,
        );
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menyimpan produk.");
        return false;
      }
    },
    [cms.products, router, setCms],
  );

  const deleteProduct = useCallback(
    async (id: string): Promise<boolean> => {
      const existing = cms.products.find((p) => p.id === id);
      try {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menghapus produk."));
          return false;
        }
        setCms((prev) => ({
          ...prev,
          products: prev.products.filter((p) => p.id !== id),
          reviews: prev.reviews.filter((r) => r.productId !== id),
        }));
        commitClientState((prev) => ({
          ...prev,
          cart: prev.cart.filter((i) => i.productId !== id),
          wishlist: prev.wishlist.filter((x) => x !== id),
          compare: prev.compare.filter((x) => x !== id),
        }));
        toast(`${existing?.name ?? "Produk"} dihapus.`);
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menghapus produk.");
        return false;
      }
    },
    [cms.products, router, setCms],
  );

  const duplicateProduct = useCallback(
    async (id: string): Promise<boolean> => {
      const source = cms.products.find((p) => p.id === id);
      try {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}/duplicate`, {
          method: "POST",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menduplikasi produk."));
          return false;
        }
        const data = (await res.json()) as { product: Product };
        setCms((prev) => {
          const idx = prev.products.findIndex((p) => p.id === id);
          const next = [...prev.products];
          next.splice(idx >= 0 ? idx + 1 : 0, 0, data.product);
          return { ...prev, products: next };
        });
        toast.success(`${source?.name ?? "Produk"} diduplikasi sebagai draft.`);
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menduplikasi produk.");
        return false;
      }
    },
    [cms.products, router, setCms],
  );

  const patchProduct = useCallback(
    async (
      id: string,
      patch: Partial<Pick<Product, "isFeatured" | "isNew" | "status">>,
    ): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal memperbarui produk."));
          return false;
        }
        const data = (await res.json()) as { product: Product };
        setCms((prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === id ? data.product : p)),
        }));
        if (patch.isFeatured !== undefined)
          toast(
            patch.isFeatured
              ? "Ditandai sebagai Pilihan Unggulan."
              : "Dilepas dari Pilihan Unggulan.",
          );
        if (patch.isNew !== undefined)
          toast(patch.isNew ? "Ditandai sebagai Rilis Terbaru." : "Dilepas dari Rilis Terbaru.");
        if (patch.status !== undefined)
          toast(patch.status === "published" ? "Produk dipublikasikan." : "Produk dijadikan draft.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal memperbarui produk.");
        return false;
      }
    },
    [router, setCms],
  );

  const saveBrand = useCallback(
    async (input: { id?: string; name: string; description?: string }): Promise<boolean> => {
      try {
        const res = await fetch("/api/admin/brands", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menyimpan merek."));
          return false;
        }
        const data = (await res.json()) as { brand: Brand };
        setCms((prev) => ({
          ...prev,
          brands: input.id
            ? prev.brands.map((b) => (b.id === data.brand.id ? data.brand : b))
            : [...prev.brands, data.brand],
        }));
        toast.success(
          input.id ? `Merek ${data.brand.name} diperbarui.` : `Merek ${data.brand.name} ditambahkan.`,
        );
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menyimpan merek.");
        return false;
      }
    },
    [router, setCms],
  );

  const deleteBrand = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/brands/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menghapus merek."));
          return false;
        }
        setCms((prev) => ({ ...prev, brands: prev.brands.filter((b) => b.id !== id) }));
        toast("Merek dihapus.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menghapus merek.");
        return false;
      }
    },
    [router, setCms],
  );

  const saveCategory = useCallback(
    async (input: { id?: string; name: string; description?: string }): Promise<boolean> => {
      try {
        const res = await fetch("/api/admin/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menyimpan kategori."));
          return false;
        }
        const data = (await res.json()) as { category: Category };
        setCms((prev) => ({
          ...prev,
          categories: input.id
            ? prev.categories.map((c) => (c.id === data.category.id ? data.category : c))
            : [...prev.categories, data.category],
        }));
        toast.success(
          input.id
            ? `Kategori ${data.category.name} diperbarui.`
            : `Kategori ${data.category.name} ditambahkan.`,
        );
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menyimpan kategori.");
        return false;
      }
    },
    [router, setCms],
  );

  const deleteCategory = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menghapus kategori."));
          return false;
        }
        setCms((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== id) }));
        toast("Kategori dihapus.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menghapus kategori.");
        return false;
      }
    },
    [router, setCms],
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: OrderStatus, trackingNumber?: string): Promise<boolean> => {
      try {
        const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            ...(trackingNumber !== undefined ? { trackingNumber } : {}),
          }),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal memperbarui status pesanan."));
          return false;
        }
        const data = (await res.json()) as { order: Order; products?: Product[] };
        setCms((prev) => ({
          ...prev,
          orders: prev.orders.map((o) => (o.id === id ? data.order : o)),
          ...(data.products ? { products: data.products } : {}),
        }));
        toast.success(`Status ${data.order.orderCode} diubah ke ${ORDER_STATUS_LABEL[status]}.`);
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal memperbarui pesanan.");
        return false;
      }
    },
    [router, setCms],
  );

  const updateSiteSettings = useCallback(
    async (patch: Partial<SiteSettings>): Promise<boolean> => {
      const merged = { ...cms.siteSettings, ...patch };
      try {
        const res = await fetch("/api/admin/site-settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(merged),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal memperbarui pengaturan beranda."));
          return false;
        }
        const data = (await res.json()) as { siteSettings: SiteSettings };
        setCms((prev) => ({ ...prev, siteSettings: data.siteSettings }));
        toast.success("Konten beranda diperbarui.");
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal memperbarui pengaturan beranda.");
        return false;
      }
    },
    [cms.siteSettings, router, setCms],
  );

  const saveCoupon = useCallback(
    async (
      input: Omit<Coupon, "id" | "createdAt" | "updatedAt"> & { id?: string },
    ): Promise<boolean> => {
      try {
        const res = await fetch("/api/admin/coupons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menyimpan kupon."));
          return false;
        }
        const data = (await res.json()) as { coupon: Coupon };
        setCms((prev) => ({
          ...prev,
          coupons: input.id
            ? prev.coupons.map((c) => (c.id === data.coupon.id ? data.coupon : c))
            : [...prev.coupons, data.coupon],
        }));
        toast.success(
          input.id ? `Kupon ${data.coupon.code} diperbarui.` : `Kupon ${data.coupon.code} ditambahkan.`,
        );
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menyimpan kupon.");
        return false;
      }
    },
    [router, setCms],
  );

  const deleteCoupon = useCallback(
    async (id: string): Promise<boolean> => {
      const existing = cms.coupons.find((c) => c.id === id);
      try {
        const res = await fetch(`/api/admin/coupons/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          toast.error(await readErrorMessage(res, "Gagal menghapus kupon."));
          return false;
        }
        setCms((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== id) }));
        if (existing && client.couponCode === existing.code) {
          commitClientState((prev) => ({ ...prev, couponCode: null }));
        }
        toast(`Kupon ${existing?.code ?? ""} dihapus.`);
        router.refresh();
        return true;
      } catch {
        toast.error("Gagal menghapus kupon.");
        return false;
      }
    },
    [client.couponCode, cms.coupons, router, setCms],
  );

  const exportData = useCallback(async (): Promise<CmsExportPayload | null> => {
    try {
      const res = await fetch("/api/admin/export", { cache: "no-store" });
      if (!res.ok) {
        toast.error(await readErrorMessage(res, "Gagal mengekspor data."));
        return null;
      }
      return (await res.json()) as CmsExportPayload;
    } catch {
      return buildExportPayload(cms);
    }
  }, [cms]);

  const importData = useCallback(
    async (
      payload: unknown,
    ): Promise<{ ok: boolean; errors?: string[]; warnings?: string[] }> => {
      try {
        const res = await fetch("/api/admin/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const body = (await res.json()) as {
          ok?: boolean;
          error?: string;
          errors?: string[];
          warnings?: string[];
          snapshot?: CmsDataSnapshot;
        };
        if (!res.ok || !body.ok || !body.snapshot) {
          toast.error(body.error || "Gagal mengimpor berkas JSON.");
          return { ok: false, errors: body.errors };
        }
        setCms(() => body.snapshot!);
        commitClientState(() => EMPTY_CLIENT_STATE);
        toast.success(
          `Data berhasil diimpor ke Neon: ${body.snapshot.products.length} produk, ${body.snapshot.orders.length} pesanan.`,
        );
        router.refresh();
        return { ok: true, warnings: body.warnings };
      } catch {
        toast.error("Gagal mengimpor data ke server.");
        return { ok: false };
      }
    },
    [router, setCms],
  );

  const resetData = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/admin/reset", { method: "POST" });
      if (!res.ok) {
        toast.error(await readErrorMessage(res, "Gagal mereset data."));
        return false;
      }
      const data = (await res.json()) as { snapshot: CmsDataSnapshot };
      setCms(() => data.snapshot);
      commitClientState(() => EMPTY_CLIENT_STATE);
      toast.success("Data database dikembalikan ke kondisi awal (foto Vercel Blob tetap terjaga).");
      router.refresh();
      return true;
    } catch {
      toast.error("Gagal mereset data.");
      return false;
    }
  }, [router, setCms]);

  const value = useMemo<StoreContextValue>(
    () => ({
      ...cms,
      ...client,
      ...derived,
      hydrated,
      theme,
      toggleTheme,
      addToCart,
      setCartQuantity,
      removeFromCart,
      applyCoupon,
      removeCoupon,
      placeOrder,
      lookupOrder,
      refreshAdminSnapshot,
      toggleWishlist,
      toggleCompare,
      setCompareSlot,
      clearCompare,
      addReview,
      toggleReviewVerified,
      deleteReview,
      uploadMedia,
      saveProduct,
      deleteProduct,
      duplicateProduct,
      patchProduct,
      saveBrand,
      deleteBrand,
      saveCategory,
      deleteCategory,
      updateOrderStatus,
      updateSiteSettings,
      saveCoupon,
      deleteCoupon,
      exportData,
      importData,
      resetData,
      cartOpen,
      setCartOpen,
      checkoutOpen,
      setCheckoutOpen,
      quickViewId,
      setQuickViewId,
    }),
    [
      cms,
      client,
      derived,
      hydrated,
      theme,
      toggleTheme,
      addToCart,
      setCartQuantity,
      removeFromCart,
      applyCoupon,
      removeCoupon,
      placeOrder,
      lookupOrder,
      refreshAdminSnapshot,
      toggleWishlist,
      toggleCompare,
      setCompareSlot,
      clearCompare,
      addReview,
      toggleReviewVerified,
      deleteReview,
      uploadMedia,
      saveProduct,
      deleteProduct,
      duplicateProduct,
      patchProduct,
      saveBrand,
      deleteBrand,
      saveCategory,
      deleteCategory,
      updateOrderStatus,
      updateSiteSettings,
      saveCoupon,
      deleteCoupon,
      exportData,
      importData,
      resetData,
      cartOpen,
      checkoutOpen,
      quickViewId,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <Toaster theme={theme} position="top-center" />
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam <StoreProvider>.");
  return ctx;
}
