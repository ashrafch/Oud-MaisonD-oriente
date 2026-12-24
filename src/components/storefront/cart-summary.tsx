'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { calculateCart, formatPrice, mergeProducts, useCartStore, type CartItem, type DeliveryMethod } from '@/lib/cart/store';
import { checkCoupon, useActiveCoupons } from '@/lib/cart/use-active-coupons';
import { useShippingConfig } from '@/lib/cart/use-shipping-config';
import type { Product } from '@/types/catalog';

type CartTotals = ReturnType<typeof calculateCart>;

/** Carrello, prodotti e totali: la stessa fonte per pannello laterale, pagina carrello e pagamento. */
export function useCart(initialProducts: Product[], delivery: DeliveryMethod = 'shipping') {
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const catalogProducts = useCartStore((state) => state.catalogProducts);
  const coupons = useActiveCoupons();
  const shipping = useShippingConfig();
  // I dati appena letti dal server vincono su quelli salvati nel browser: prezzi e scorte possono essere cambiati.
  const products = useMemo(() => mergeProducts(initialProducts, catalogProducts), [initialProducts, catalogProducts]);
  const totals = useMemo(() => calculateCart(items, products, couponCode, coupons, shipping, delivery), [items, products, couponCode, coupons, shipping, delivery]);
  const lines = items.flatMap((item) => { const product = products.find((entry) => entry.id === item.productId); return product ? [{ item, product }] : []; });
  return { items, lines, products, totals, coupons, couponCode, shipping };
}

type CartRow = { item: CartItem; product: Product };

/** Le scorte possono scendere dopo l'aggiunta: si sistema con un tocco, prima che il pagamento venga rifiutato. */
export function StockNotice({ lines, className = '' }: { lines: CartRow[]; className?: string }) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const short = lines.filter(({ item, product }) => item.quantity > product.stock);
  if (!short.length) return null;
  return (
    <div role="status" className={`rounded-2xl border border-oud/30 bg-oud/5 p-4 text-sm ${className}`}>
      <ul className="grid gap-1">{short.map(({ item, product }) => <li key={product.id}><strong>{product.name}</strong>: {product.stock > 0 ? `ne vuoi ${item.quantity}, ne ${product.stock === 1 ? 'resta 1' : `restano ${product.stock}`}` : 'nel frattempo è andato esaurito'}.</li>)}</ul>
      <button type="button" className="mt-1 inline-flex min-h-11 items-center font-semibold text-oud underline underline-offset-4" onClick={() => short.forEach(({ product }) => setQuantity(product.id, product.stock))}>Aggiorna il carrello</button>
    </div>
  );
}

/** Finché il carrello salvato non è stato letto: stesso titolo e stesso ingombro, senza dire che è vuoto. */
export function CartPlaceholder({ title }: { title: string }) {
  return (
    <section className="container min-h-[60vh] pb-16 pt-8 sm:pt-14 lg:pb-24" aria-busy="true">
      <h1 className="font-serif text-5xl leading-none sm:text-7xl">{title}</h1>
      <div aria-hidden="true" className="mt-8 grid gap-4 lg:max-w-[720px]">{[0, 1].map((row) => <div key={row} className="surface h-28 animate-pulse" />)}</div>
    </section>
  );
}

export function CartLine({ item, product, onNavigate }: { item: CartItem; product: Product; onNavigate?: () => void }) {
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  return (
    <li className="flex gap-4 py-4">
      <Link href={`/products/${product.slug}`} onClick={onNavigate} tabIndex={-1} aria-hidden="true" className="relative h-28 w-[88px] shrink-0 overflow-hidden rounded-2xl bg-[#230b08]"><Image src={product.image} alt="" fill sizes="88px" className="object-cover" /></Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div><Link href={`/products/${product.slug}`} onClick={onNavigate} className="focus-ring font-semibold leading-tight hover:text-oud">{product.name}</Link><p className="mt-0.5 text-sm text-ink/70">{product.brand}</p></div>
          <button type="button" className="icon-btn -mr-2 -mt-2" aria-label={`Togli ${product.name} dal carrello`} title="Togli" onClick={(event) => {
            // La riga sparisce con il suo pulsante: chi usa la tastiera continua da quella accanto.
            const row = event.currentTarget.closest('li');
            (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLElement>('a:not([tabindex])')?.focus({ preventScroll: true });
            removeItem(product.id);
          }}><Trash2 size={17} /></button>
        </div>
        {product.stock < item.quantity ? <p className="mt-1 text-sm font-semibold text-oud">{product.stock > 0 ? `Ne restano solo ${product.stock}` : 'Nel frattempo è andato esaurito'}</p> : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <div className="flex items-center rounded-full border border-ink/20" role="group" aria-label={`Quantità di ${product.name}`}>
            <button type="button" className="icon-btn" aria-label="Diminuisci" disabled={item.quantity <= 1} onClick={() => setQuantity(product.id, item.quantity - 1)}><Minus size={15} /></button>
            <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
            <button type="button" className="icon-btn" aria-label="Aumenta" disabled={item.quantity >= Math.min(99, product.stock)} onClick={() => setQuantity(product.id, item.quantity + 1)}><Plus size={15} /></button>
          </div>
          <p className="font-semibold tabular-nums">{formatPrice(product.price * item.quantity)}</p>
        </div>
      </div>
    </li>
  );
}

export function FreeShippingBar({ totals, threshold }: { totals: CartTotals; threshold: number }) {
  if (threshold <= 0 || !totals.subtotal) return null;
  const spent = totals.subtotal - totals.discount;
  const missing = threshold - spent;
  return (
    <div>
      <p className="text-sm" role="status">{missing > 0 ? <>Ti mancano <strong>{formatPrice(missing)}</strong> per la spedizione gratuita</> : <strong className="text-emerald-800">La spedizione è gratuita</strong>}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/10"><div className={`h-full origin-left rounded-full transition-transform duration-700 ${missing > 0 ? 'bg-saffron' : 'bg-emerald-700'}`} style={{ transform: `scaleX(${Math.min(1, spent / threshold)})` }} /></div>
    </div>
  );
}

export function TotalsList({ totals, delivery = 'shipping' }: { totals: CartTotals; delivery?: DeliveryMethod }) {
  return (
    <dl className="grid gap-2 text-sm tabular-nums">
      <div className="flex justify-between"><dt>Prodotti</dt><dd>{formatPrice(totals.subtotal)}</dd></div>
      {totals.discount ? <div className="flex justify-between text-emerald-800"><dt>Sconto</dt><dd>−{formatPrice(totals.discount)}</dd></div> : null}
      <div className="flex justify-between"><dt>{delivery === 'pickup' ? 'Ritiro in boutique' : 'Spedizione'}</dt><dd>{totals.shipping ? formatPrice(totals.shipping) : 'Gratis'}</dd></div>
      <div className="mt-1 flex justify-between border-t border-ink/10 pt-3 text-lg font-bold"><dt>Totale</dt><dd>{formatPrice(totals.total)}</dd></div>
    </dl>
  );
}

export function CouponField() {
  const couponCode = useCartStore((state) => state.couponCode);
  const setCouponCode = useCartStore((state) => state.setCouponCode);
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [saved, setSaved] = useState<'checking' | 'valid' | 'expired' | 'unknown'>('checking');

  // Il codice resta salvato nel browser anche per settimane: "applicato" si scrive solo se vale ancora.
  useEffect(() => {
    if (!couponCode) return;
    let isCurrent = true;
    setSaved('checking');
    checkCoupon(couponCode).then((coupon) => (coupon ? 'valid' as const : 'expired' as const), () => 'unknown' as const).then((result) => { if (isCurrent) setSaved(result); });
    return () => { isCurrent = false; };
  }, [couponCode]);

  if (couponCode) {
    const text = { checking: 'in verifica…', valid: 'applicato', expired: 'non è più valido', unknown: 'non verificato, riprova tra poco' }[saved];
    return (
      <p role="status" className={`flex items-center justify-between gap-2 rounded-2xl border py-1 pl-4 pr-1 text-sm ${saved === 'valid' ? 'border-emerald-800/25 bg-emerald-700/10' : 'border-ink/20'}`}><span>Codice <strong>{couponCode}</strong> {text}</span><button type="button" className="icon-btn" aria-label="Togli il codice sconto" onClick={() => setCouponCode('')}><X size={16} /></button></p>
    );
  }

  const apply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setIsChecking(true);
    setMessage('');
    try {
      if (await checkCoupon(draft)) { setCouponCode(draft.trim().toUpperCase()); setDraft(''); }
      else setMessage('Questo codice non è valido o è scaduto.');
    } catch {
      setMessage('Non riesco a verificare il codice. Riprova tra poco.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <details className="group">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline decoration-ink/30 underline-offset-4">Hai un codice sconto?</summary>
      <form className="flex gap-2 pb-1" onSubmit={(event) => void apply(event)}>
        <input aria-label="Codice sconto" aria-invalid={Boolean(message)} autoCapitalize="characters" autoComplete="off" className="field min-w-0 flex-1 uppercase" value={draft} onChange={(event) => { setDraft(event.target.value); setMessage(''); }} />
        <button type="submit" className="btn btn-outline" disabled={isChecking || !draft.trim()}>{isChecking ? 'Verifico…' : 'Applica'}</button>
      </form>
      <p role="alert" className="text-sm text-oud">{message}</p>
    </details>
  );
}
