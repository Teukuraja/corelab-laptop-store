"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { ProductImage } from "@/components/storefront/ProductImage";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/context/StoreContext";
import { NUM, formatRupiah, shippingCost } from "@/lib/format";
import { COURIERS, PAYMENT_METHODS } from "@/lib/store-config";
import { cn } from "@/lib/utils";
import type { Order } from "@/types/cms";

const EMPTY = { name: "", phone: "", email: "", address: "", city: "", notes: "" };
type FormState = typeof EMPTY;
type Errors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): Errors {
  const errors: Errors = {};
  if (form.name.trim().length < 3) errors.name = "Isi nama lengkap penerima.";
  if (!/^[0-9+\-\s]{9,16}$/.test(form.phone.trim()))
    errors.phone = "Isi nomor HP yang valid, misalnya 0812-3456-7890.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    errors.email = "Isi alamat email yang valid.";
  if (form.address.trim().length < 10) errors.address = "Isi alamat lengkap beserta nomor rumah.";
  if (form.city.trim().length < 3) errors.city = "Isi kota atau kabupaten tujuan.";
  return errors;
}

function Choice({
  selected,
  onClick,
  title,
  meta,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  meta?: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cn(
        "flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent",
        selected && "border-highlight ring-2 ring-highlight/40",
      )}
    >
      <span className="min-w-0 font-medium">{title}</span>
      {meta && <span className={cn("shrink-0 text-xs text-muted-foreground", NUM)}>{meta}</span>}
    </button>
  );
}

export function CheckoutModal() {
  const { checkoutOpen, setCheckoutOpen, cartLines, subtotal, discount, couponCode, placeOrder } =
    useStore();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [courierId, setCourierId] = useState<string>(COURIERS[0].id);
  const [payment, setPayment] = useState<string>(PAYMENT_METHODS[0]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState<Order | null>(null);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setDone(null);
      setErrors({});
      setSubmitError(null);
      setSubmitting(false);
    }
    setCheckoutOpen(open);
  };

  const courier = COURIERS.find((c) => c.id === courierId) ?? COURIERS[0];
  const afterDiscount = subtotal - discount;
  const shipping = shippingCost(afterDiscount, courier.cost);
  const total = afterDiscount + shipping;

  const set = (key: keyof FormState) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const notes = form.notes.trim();
    setSubmitError(null);
    setSubmitting(true);
    const order = await placeOrder(
      {
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          ...(notes ? { notes } : {}),
        },
        courier: { courier: courier.courier, service: courier.service, cost: courier.cost },
        paymentMethod: payment,
      },
      (msg) => setSubmitError(msg),
    );
    setSubmitting(false);
    if (order) {
      setDone(order);
      setForm(EMPTY);
    }
  };

  const field = (
    key: keyof FormState,
    label: string,
    props: React.ComponentProps<typeof Input> = {},
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={`co-${key}`}>{label}</Label>
      <Input
        id={`co-${key}`}
        value={form[key]}
        onChange={set(key)}
        aria-invalid={!!errors[key]}
        {...props}
      />
      {errors[key] && <p className="text-xs text-destructive">{errors[key]}</p>}
    </div>
  );

  return (
    <Dialog open={checkoutOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[94vh] max-w-4xl overflow-y-auto rounded-2xl bg-card p-0 sm:rounded-2xl">
        {done ? (
          <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
            <CheckCircle2 className="size-10 text-success" strokeWidth={1.5} />
            <DialogHeader className="items-center">
              <DialogTitle className="text-2xl tracking-tight">Pesanan berhasil dibuat</DialogTitle>
              <DialogDescription>
                Terima kasih, {done.customer.name}. Simpan kode pesanan di bawah untuk melacak
                status pengiriman.
              </DialogDescription>
            </DialogHeader>
            <div className="w-full max-w-sm rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">Kode pesanan</p>
              <p className={cn("mt-1 text-2xl font-semibold tracking-tight", NUM)}>
                {done.orderCode}
              </p>
              <dl className={cn("mt-4 space-y-1 text-left text-sm", NUM)}>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Total pembayaran</dt>
                  <dd className="font-medium">{formatRupiah(done.total)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Metode</dt>
                  <dd className="text-right">{done.paymentMethod}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Kurir</dt>
                  <dd className="text-right">
                    {done.shipping.courier} {done.shipping.service}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link
                  href={`/lacak-pesanan?kode=${encodeURIComponent(done.orderCode)}`}
                  onClick={() => setCheckoutOpen(false)}
                >
                  Lacak Pesanan
                </Link>
              </Button>
              <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
                Lanjut Belanja
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} noValidate className="grid md:grid-cols-[1.4fr_1fr]">
            <div className="space-y-6 p-5 sm:p-6">
              <DialogHeader className="text-left">
                <DialogTitle className="text-xl tracking-tight">Checkout</DialogTitle>
                <DialogDescription>
                  Simulasi pembelian. Pesanan tercatat langsung di database FLAPTOP.
                </DialogDescription>
              </DialogHeader>

              <fieldset className="space-y-3">
                <legend className="mb-3 text-sm font-semibold">Data pembeli</legend>
                {field("name", "Nama lengkap", { autoComplete: "name" })}
                <div className="grid gap-3 sm:grid-cols-2">
                  {field("phone", "Nomor HP", {
                    type: "tel",
                    autoComplete: "tel",
                    placeholder: "0812-3456-7890",
                  })}
                  {field("email", "Email", {
                    type: "email",
                    autoComplete: "email",
                    placeholder: "nama@email.com",
                  })}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="co-address">Alamat lengkap</Label>
                  <Textarea
                    id="co-address"
                    rows={2}
                    value={form.address}
                    onChange={set("address")}
                    aria-invalid={!!errors.address}
                    autoComplete="street-address"
                  />
                  {errors.address && <p className="text-xs text-destructive">{errors.address}</p>}
                </div>
                {field("city", "Kota / Kabupaten", { autoComplete: "address-level2" })}
                {field("notes", "Catatan untuk kurir (opsional)")}
              </fieldset>

              <fieldset>
                <legend className="mb-3 text-sm font-semibold">Kurir pengiriman</legend>
                <div role="radiogroup" aria-label="Kurir pengiriman" className="grid gap-2">
                  {COURIERS.map((c) => (
                    <Choice
                      key={c.id}
                      selected={c.id === courierId}
                      onClick={() => setCourierId(c.id)}
                      title={`${c.courier} ${c.service}`}
                      meta={shippingCost(afterDiscount, c.cost) === 0 ? "Gratis" : formatRupiah(c.cost)}
                    />
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-3 text-sm font-semibold">Metode pembayaran</legend>
                <div
                  role="radiogroup"
                  aria-label="Metode pembayaran"
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <Choice key={m} selected={m === payment} onClick={() => setPayment(m)} title={m} />
                  ))}
                </div>
              </fieldset>
            </div>

            <aside className="flex flex-col gap-4 border-t bg-background/50 p-5 sm:p-6 md:border-l md:border-t-0">
              <h3 className="text-sm font-semibold">Ringkasan pesanan</h3>
              <ul className="space-y-3">
                {cartLines.map(({ item, product, variant, lineTotal }) => (
                  <li key={`${item.productId}-${item.variantId}`} className="flex gap-3">
                    <ProductImage
                      src={product.images[0]?.url}
                      alt={product.name}
                      className="w-16 shrink-0 self-start rounded-md"
                    />
                    <div className={cn("min-w-0 flex-1 text-sm", NUM)}>
                      <p className="truncate font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {variant.label} · {item.quantity}×
                      </p>
                      <p>{formatRupiah(lineTotal)}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <dl className={cn("space-y-1.5 border-t pt-4 text-sm", NUM)}>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{formatRupiah(subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Diskon ({couponCode})</dt>
                    <dd>-{formatRupiah(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Ongkos kirim</dt>
                  <dd>{shipping === 0 ? "Gratis" : formatRupiah(shipping)}</dd>
                </div>
                <div className="flex justify-between border-t pt-2 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatRupiah(total)}</dd>
                </div>
              </dl>
              {submitError && (
                <p
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {submitError}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                className="mt-auto w-full"
                disabled={cartLines.length === 0 || submitting}
              >
                {submitting ? "Memproses…" : "Konfirmasi Pesanan"}
              </Button>
            </aside>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
