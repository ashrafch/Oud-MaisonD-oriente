'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CreditCard, Lock, MessageCircle, Store, Truck, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { boutique } from '@/data/boutique';
import { formatPrice, useCartStore, type CustomerDraft, type DeliveryMethod } from '@/lib/cart/store';
import { useMounted } from '@/lib/cart/use-mounted';
import type { Product } from '@/types/catalog';
import { CartPlaceholder, CouponField, StockNotice, TotalsList, useCart } from './cart-summary';

type TextField = 'fullName' | 'email' | 'phone' | 'address' | 'zip' | 'city';
type Payment = 'manual' | 'stripe' | 'paypal';

export const CHECKOUT_DRAFT = 'oude-dati-ordine';
const emptyCustomer: CustomerDraft = { fullName: '', email: '', phone: '', address: '', city: '', zip: '', notes: '' };
const stripeEnabled = Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
const paypalEnabled = process.env.NEXT_PUBLIC_PAYPAL_ENABLED === 'true' && Boolean(process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID);

const rules: Record<TextField, { valid: (value: string) => boolean; message: string }> = {
  fullName: { valid: (value) => value.length >= 2, message: 'Scrivi nome e cognome.' },
  email: { valid: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value), message: 'Controlla l’email: ci arriva la conferma dell’ordine.' },
  phone: { valid: (value) => value.replace(/\D/g, '').length >= 6, message: 'Serve un numero di telefono per la consegna.' },
  address: { valid: (value) => value.length >= 5, message: 'Scrivi via e numero civico.' },
  zip: { valid: (value) => /^\d{5}$/.test(value), message: 'Il CAP ha 5 cifre.' },
  city: { valid: (value) => value.length >= 2, message: 'Scrivi la città.' }
};

declare global {
  interface Window {
    paypal?: {
      Buttons: (config: {
        createOrder: () => Promise<string>;
        onApprove: (data: { orderID: string }) => Promise<void>;
        onError: (error: unknown) => void;
      }) => { render: (selector: string) => Promise<void>; close?: () => void };
    };
  }
}

export function CheckoutClient({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const router = useRouter();
  const notify = useCartStore((state) => state.notify);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [delivery, setDelivery] = useState<DeliveryMethod>('shipping');
  const [payment, setPayment] = useState<Payment>(stripeEnabled ? 'stripe' : 'manual');
  const [checked, setChecked] = useState<Partial<Record<TextField, boolean>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [failure, setFailure] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const mounted = useMounted();
  const paypalInternalOrderId = useRef<string | undefined>(undefined);
  const { items, lines, totals, coupons, couponCode } = useCart(initialProducts, delivery);

  // I dati restano in questa scheda del browser: chi va su Stripe e torna indietro non li riscrive.
  useEffect(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(CHECKOUT_DRAFT) ?? 'null') as { customer?: Partial<CustomerDraft>; delivery?: DeliveryMethod } | null;
      if (!draft) return;
      setCustomer({ ...emptyCustomer, ...draft.customer });
      if (draft.delivery === 'pickup') setDelivery('pickup');
    } catch { sessionStorage.removeItem(CHECKOUT_DRAFT); }
  }, []);
  useEffect(() => {
    if (customer === emptyCustomer && delivery === 'shipping') return;
    sessionStorage.setItem(CHECKOUT_DRAFT, JSON.stringify({ customer, delivery }));
  }, [customer, delivery]);
  // Con "indietro" il browser può riproporre la pagina com'era, con il pulsante ancora in attesa.
  useEffect(() => {
    const wake = (event: PageTransitionEvent) => { if (event.persisted) setIsSubmitting(false); };
    window.addEventListener('pageshow', wake);
    return () => window.removeEventListener('pageshow', wake);
  }, []);

  const fields: TextField[] = delivery === 'pickup' ? ['fullName', 'email', 'phone'] : ['fullName', 'email', 'phone', 'address', 'zip', 'city'];
  const isFieldValid = (field: TextField) => rules[field].valid((customer[field] ?? '').trim());
  const firstInvalid = fields.find((field) => !isFieldValid(field));

  const showMissing = () => {
    setChecked(Object.fromEntries(fields.map((field) => [field, true])));
    if (firstInvalid) form.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
  };

  const orderBody = {
    items,
    customer: { ...customer, deliveryMethod: delivery, ...(delivery === 'pickup' ? { address: '', city: '', zip: '' } : {}) },
    couponCode: coupons.length ? couponCode : '',
    ...totals
  };

  const post = async <T,>(url: string, body: object): Promise<T> => {
    const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const payload = await response.json() as T & { error?: string };
    if (!response.ok) throw new Error(payload.error);
    return payload;
  };

  const submitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFailure('');
    if (firstInvalid) { showMissing(); return; }
    if (payment === 'paypal') return;
    setIsSubmitting(true);
    try {
      if (payment === 'stripe') {
        const { url } = await post<{ url?: string }>('/api/checkout', { mode: 'stripe_checkout', ...orderBody });
        if (!url) throw new Error();
        window.location.href = url;
        return;
      }
      const { order } = await post<{ order?: { id: string } }>('/api/checkout', { mode: 'manual_order', ...orderBody });
      if (!order) throw new Error();
      // Il carrello lo svuota la pagina di conferma: farlo qui mostrerebbe per un attimo "Il carrello è vuoto".
      router.push(`/checkout/success?order=${order.id}`);
    } catch (error) {
      setFailure(`${error instanceof Error && error.message ? `${error.message}. ` : ''}${payment === 'stripe' ? 'Il pagamento non è partito e non ti è stato addebitato nulla.' : 'La richiesta non risulta inviata.'} Il carrello è ancora qui: riprova tra poco.`);
      setIsSubmitting(false);
    }
  };

  // I pulsanti PayPal si disegnano una volta sola: leggono sempre l'ultimo stato da qui.
  const paypalFlow = useRef({ create: async () => '', capture: async (_: string) => undefined as void });
  paypalFlow.current = {
    create: async () => {
      if (firstInvalid) { showMissing(); throw new Error('Completa prima i tuoi dati'); }
      const created = await post<{ paypalOrderId?: string; orderId?: string }>('/api/paypal/orders', orderBody);
      if (!created.paypalOrderId || !created.orderId) throw new Error('Ordine PayPal non creato');
      paypalInternalOrderId.current = created.orderId;
      return created.paypalOrderId;
    },
    capture: async (paypalOrderId) => {
      const captured = await post<{ status?: string; orderId?: string }>(`/api/paypal/orders/${paypalOrderId}/capture`, { orderId: paypalInternalOrderId.current });
      if (captured.status !== 'COMPLETED') throw new Error('Pagamento PayPal non completato');
      router.push(`/checkout/success?order=${captured.orderId ?? paypalInternalOrderId.current}&payment=paypal`);
    }
  };

  const renderPayPalButtons = useCallback(() => {
    const container = document.getElementById('paypal-button-container');
    if (!container || !window.paypal) return;
    container.innerHTML = '';
    const onError = (error: unknown) => notify({ title: 'Pagamento PayPal non completato', description: error instanceof Error && error.message ? error.message : 'Riprova o scegli un altro metodo.', tone: 'warning' });
    void window.paypal.Buttons({
      createOrder: () => paypalFlow.current.create(),
      onApprove: async (data) => { try { await paypalFlow.current.capture(data.orderID); } catch (error) { onError(error); } },
      onError
    }).render('#paypal-button-container');
  }, [notify]);

  useEffect(() => {
    if (!paypalEnabled || payment !== 'paypal') return;
    const loaded = document.getElementById('paypal-sdk');
    if (loaded && window.paypal) { renderPayPalButtons(); return; }
    const script = (loaded as HTMLScriptElement | null) ?? document.createElement('script');
    if (!loaded) {
      script.id = 'paypal-sdk';
      script.src = `https://www.paypal.com/sdk/js?client-id=${process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID}&currency=EUR&intent=capture`;
      script.async = true;
      document.body.appendChild(script);
    }
    script.addEventListener('load', renderPayPalButtons);
    return () => script.removeEventListener('load', renderPayPalButtons);
  }, [payment, renderPayPalButtons]);

  if (!mounted) return <CartPlaceholder title="Completa l’ordine" />;
  if (!lines.length) {
    return (
      <section className="container grid min-h-[60vh] content-center justify-items-center py-16 text-center">
        <h1 className="font-serif text-5xl leading-none sm:text-7xl">Il carrello è vuoto</h1>
        <p className="mt-5 text-soft">Scegli un profumo per proseguire.</p>
        <Button href="/products" className="mt-8">Scopri i profumi</Button>
      </section>
    );
  }

  const input = (name: TextField, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, className = '') => {
    const error = checked[name] && !isFieldValid(name) ? rules[name].message : '';
    return (
      <label className={`grid content-start gap-1.5 text-sm font-semibold ${className}`}>{label}
        <input
          name={name} className={`field min-w-0 !text-base font-normal ${error ? '!border-oud' : ''}`} value={customer[name] ?? ''}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-errore` : undefined}
          onChange={(event) => setCustomer((current) => ({ ...current, [name]: event.target.value }))}
          onBlur={(event) => { if (event.target.value) setChecked((current) => ({ ...current, [name]: true })); }} {...props}
        />
        {error ? <span id={`${name}-errore`} className="font-normal text-oud">{error}</span> : null}
      </label>
    );
  };

  const payments = [
    ...(stripeEnabled ? [{ id: 'stripe' as const, icon: CreditCard, label: 'Carta', detail: 'Paghi sulla pagina protetta di Stripe.' }] : []),
    ...(paypalEnabled ? [{ id: 'paypal' as const, icon: Wallet, label: 'PayPal', detail: 'Paghi con il tuo account PayPal.' }] : []),
    { id: 'manual' as const, icon: MessageCircle, label: 'Prima parliamone', detail: 'Invii la richiesta senza pagare. Ti contattiamo noi per conferma e pagamento.' }
  ];

  return (
    <section className="container pb-16 pt-8 sm:pt-14 lg:pb-24">
      <h1 className="font-serif text-5xl leading-none sm:text-7xl">Completa l’ordine</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
        <form ref={form} onSubmit={(event) => void submitOrder(event)} noValidate className="grid content-start gap-10">
          <fieldset>
            <legend className="font-serif text-3xl">Come vuoi riceverlo?</legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Choice name="delivery" icon={Truck} label="Spedizione a casa" detail="In tutta Italia" checked={delivery === 'shipping'} onChange={() => setDelivery('shipping')} />
              <Choice name="delivery" icon={Store} label="Ritiro in boutique" detail={`Gratis, ${boutique.address}`} checked={delivery === 'pickup'} onChange={() => setDelivery('pickup')} />
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-serif text-3xl">I tuoi dati</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-6">
              {input('fullName', 'Nome e cognome', { autoComplete: 'name' }, 'sm:col-span-6')}
              {input('email', 'Email', { type: 'email', autoComplete: 'email', inputMode: 'email' }, 'sm:col-span-3')}
              {input('phone', 'Telefono', { type: 'tel', autoComplete: 'tel' }, 'sm:col-span-3')}
              {delivery === 'shipping' ? <>
                {input('address', 'Via e numero civico', { autoComplete: 'street-address' }, 'sm:col-span-6')}
                {input('zip', 'CAP', { autoComplete: 'postal-code', inputMode: 'numeric', maxLength: 5 }, 'sm:col-span-2')}
                {input('city', 'Città', { autoComplete: 'address-level2' }, 'sm:col-span-4')}
              </> : null}
            </div>
            <details className="mt-3"><summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline decoration-ink/30 underline-offset-4">Aggiungi una nota per la boutique</summary>
              <textarea aria-label="Nota per la boutique" maxLength={2000} value={customer.notes} onChange={(event) => setCustomer((current) => ({ ...current, notes: event.target.value }))} className="field min-h-24 w-full !text-base" placeholder="Per esempio: è un regalo" />
            </details>
          </fieldset>

          <fieldset>
            <legend className="font-serif text-3xl">Come vuoi pagare?</legend>
            <div className="mt-4 grid gap-3">{payments.map(({ id, ...choice }) => <Choice key={id} name="payment" {...choice} checked={payment === id} onChange={() => setPayment(id)} />)}</div>
          </fieldset>

          <div>
            <StockNotice lines={lines} className="mb-4" />
            <p role="alert" className={failure ? 'mb-4 rounded-2xl border border-oud/30 bg-oud/5 p-4 text-sm' : ''}>{failure}</p>
            {payment === 'paypal' ? <div id="paypal-button-container" /> : (
              <button type="submit" className="btn btn-primary w-full !min-h-14 !text-base" disabled={isSubmitting}>
                {payment === 'stripe' ? <Lock size={18} aria-hidden="true" /> : null}
                {isSubmitting ? 'Un momento…' : payment === 'stripe' ? `Paga ${formatPrice(totals.total)}` : 'Invia la richiesta'}
              </button>
            )}
            <p className="mt-3 text-center text-sm text-ink/70">Proseguendo accetti i <a href="/terms" target="_blank" className="underline underline-offset-4">termini di vendita</a> e l’<a href="/privacy" target="_blank" className="underline underline-offset-4">informativa privacy</a>.</p>
          </div>
        </form>

        <aside aria-label="Riepilogo dell’ordine" className="surface row-start-1 h-fit p-5 sm:p-6 lg:sticky lg:top-24 lg:col-start-2">
          <ul className="grid gap-3">
            {lines.map(({ item, product }) => (
              <li key={product.id} className="flex items-center gap-3 text-sm">
                <span className="relative h-16 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#230b08]"><Image src={product.image} alt="" fill sizes="56px" className="object-cover" /></span>
                <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight">{product.name}</span><span className="text-ink/70">{item.quantity === 1 ? '1 pezzo' : `${item.quantity} pezzi`}</span></span>
                <span className="font-semibold tabular-nums">{formatPrice(product.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 border-t border-ink/10 pt-2"><CouponField /></div>
          <div className="mt-3"><TotalsList totals={totals} delivery={delivery} /></div>
        </aside>
      </div>
    </section>
  );
}

function Choice({ name, icon: Icon, label, detail, checked, onChange }: { name: string; icon: typeof Truck; label: string; detail: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={`flex cursor-pointer items-start gap-4 rounded-[20px] border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)] ${checked ? 'border-oud bg-oud/5' : 'border-[var(--field-line)] bg-[#fffdf9] hover:border-saffron'}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      <Icon size={22} className={`mt-0.5 shrink-0 ${checked ? 'text-oud' : 'text-ink/65'}`} aria-hidden="true" />
      <span className="min-w-0 flex-1"><span className="block font-semibold">{label}</span><span className="mt-0.5 block text-sm leading-5 text-ink/75">{detail}</span></span>
      <span aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 ${checked ? 'border-[6px] border-oud' : 'border-ink/50'}`} />
    </label>
  );
}
