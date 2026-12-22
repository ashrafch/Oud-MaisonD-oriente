'use client';

import { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Copy, Mail, MapPin, MessageCircle, Phone, RotateCcw, Store, Truck, XCircle } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { getOrderStage, isOpenStage, nextStep, orderCode, stageLabel, stepsFor, type NextStep, type SettableStage } from '@/lib/orders/workflow';
import type { AdminOrder } from '@/lib/supabase/orders';
import { OrderProgress } from '@/components/orders/order-progress';

export type OrderChange = { stage?: SettableStage; markPaid?: true; notifyCustomer?: boolean; trackingCode?: string; internalNotes?: string };

type OrderDetailProps = {
  order: AdminOrder;
  disabled: boolean;
  onChange: (change: OrderChange) => Promise<boolean>;
  onRefund: (manual: boolean) => Promise<boolean>;
};

export const isAwaitingCard = (order: AdminOrder) =>
  getOrderStage(order) === 'payment' && (order.paymentProvider === 'stripe' || order.paymentProvider === 'paypal');

export function PaymentBadge({ order }: { order: AdminOrder }) {
  const [label, tone] = order.paymentStatus === 'paid' ? ['Pagato', 'bg-emerald-100 text-emerald-900']
    : order.paymentStatus === 'refunded' ? ['Rimborsato', 'bg-ink/10 text-ink']
    : order.paymentStatus === 'failed' ? ['Pagamento non riuscito', 'bg-oud/10 text-oud']
    : ['Non pagato', 'bg-amber-100 text-amber-950'];
  return <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span>;
}

export function StepForm({ order, step, disabled, onChange }: { order: AdminOrder; step: NextStep; disabled: boolean; onChange: OrderDetailProps['onChange'] }) {
  const [trackingCode, setTrackingCode] = useState(order.trackingCode ?? '');
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const isShipping = step.stage === 'shipped';

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void onChange({ stage: step.stage, notifyCustomer, ...(isShipping ? { trackingCode } : {}) });
      }}
    >
      <p className="text-sm leading-6 text-ink/75">{step.detail}</p>
      {isShipping ? (
        <label className="grid gap-1.5 text-sm font-semibold">Codice di tracciamento
          <input className="field font-normal" value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} autoComplete="off" />
          <span className="font-normal text-ink/70">Facoltativo. Il cliente lo trova nell’email e nella pagina del suo ordine.</span>
        </label>
      ) : null}
      {step.emailsCustomer ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-oud" checked={notifyCustomer} onChange={(event) => setNotifyCustomer(event.target.checked)} />
          <span>Avvisa {order.customer.fullName || 'il cliente'} con un’email</span>
        </label>
      ) : null}
      <button type="submit" className="btn btn-primary w-full" disabled={disabled}>{step.label} <ArrowRight size={17} /></button>
    </form>
  );
}

export function OrderDetail({ order, disabled, onChange, onRefund }: OrderDetailProps) {
  const notify = useCartStore((state) => state.notify);
  const [notes, setNotes] = useState(order.internalNotes ?? '');
  const [tracking, setTracking] = useState(order.trackingCode ?? '');
  const [closing, setClosing] = useState(false);
  const stage = getOrderStage(order);
  const step = nextStep(stage, order.deliveryMethod);
  const isOpen = isOpenStage(stage);
  const isPaid = order.paymentStatus === 'paid';
  const isCard = order.paymentProvider === 'stripe';
  const awaitingCard = isAwaitingCard(order);
  const pickup = order.deliveryMethod === 'pickup';
  const steps = stepsFor(order.deliveryMethod);
  const earlier = steps.slice(0, Math.max(0, steps.indexOf(stage))) as SettableStage[];
  const address = [order.customer.address, `${order.customer.zip} ${order.customer.city}`.trim()].filter(Boolean).join(', ');
  const phone = order.customer.phone.replace(/[^\d+]/g, '');
  const whatsapp = phone.replace(/^\+|^00/, '').replace(/^(3\d{8,9})$/, '39$1');

  const copyAddress = async () => {
    await navigator.clipboard.writeText(`${order.customer.fullName}\n${address}\n${order.customer.phone}`);
    notify({ title: 'Indirizzo copiato', tone: 'success' });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="order-2 grid grid-cols-[minmax(0,1fr)] content-start gap-5 lg:order-1">
        <section className="surface p-5">
          <h3 className="font-semibold text-lg">Cosa preparare</h3>
          <ul className="mt-3 divide-y divide-ink/10">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center gap-3 py-3 text-sm">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-oud/10 font-bold text-oud">{item.quantity}×</span>
                <span className="min-w-0 flex-1 font-semibold">{item.productName ?? item.productId}</span>
                <span className="tabular-nums">{formatPrice((item.unitPrice ?? 0) * item.quantity)}</span>
              </li>
            ))}
          </ul>
          {order.customer.notes ? (
            <div className="mt-3 rounded-xl border border-saffron/50 bg-saffron/10 p-4 text-sm"><p className="font-semibold">Il cliente ha scritto</p><p className="mt-1 whitespace-pre-wrap">{order.customer.notes}</p></div>
          ) : null}
          <dl className="mt-3 grid gap-1 border-t border-ink/10 pt-3 text-sm [&>div]:flex [&>div]:justify-between">
            <div><dt>Prodotti</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {order.discount ? <div><dt>Sconto</dt><dd>−{formatPrice(order.discount)}</dd></div> : null}
            <div><dt>{pickup ? 'Ritiro in boutique' : 'Spedizione'}</dt><dd>{order.shipping ? formatPrice(order.shipping) : 'Gratis'}</dd></div>
            <div className="mt-1 text-lg font-bold"><dt>Totale</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
        </section>

        <section className="surface p-5">
          <h3 className="font-semibold text-lg">{order.customer.fullName || 'Cliente'}</h3>
          <div className="mt-3 flex items-start gap-3 text-sm">
            {pickup ? <Store size={18} className="mt-0.5 shrink-0 text-oud" /> : <MapPin size={18} className="mt-0.5 shrink-0 text-oud" />}
            <p className="flex-1 leading-6">{pickup ? 'Ritira in boutique' : address || 'Indirizzo non indicato'}</p>
            {!pickup && address ? <button type="button" className="icon-btn -my-2.5" aria-label="Copia l’indirizzo" title="Copia l’indirizzo" onClick={() => void copyAddress()}><Copy size={17} /></button> : null}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a className="chip" href={`mailto:${order.customer.email}?subject=${encodeURIComponent(`Ordine ${orderCode(order.id)}`)}`}><Mail size={16} /> Email</a>
            {phone ? <a className="chip" href={`tel:${phone}`}><Phone size={16} /> Chiama</a> : null}
            {phone ? <a className="chip" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a> : null}
          </div>
          <p className="mt-3 break-words text-sm text-ink/70">{order.customer.email}{order.customer.phone ? ` · ${order.customer.phone}` : ''}</p>
        </section>
      </div>

      <div className="order-1 grid grid-cols-[minmax(0,1fr)] content-start gap-5 lg:order-2">
        <section className="surface p-5 lg:hidden"><StageSummary order={order} /></section>
        {step && !awaitingCard ? (
          <section className="rounded-[20px] border-2 border-oud/40 bg-white p-5">
            <h3 className="mb-2 font-semibold text-lg">Prossimo passo</h3>
            <StepForm key={stage} order={order} step={step} disabled={disabled} onChange={onChange} />
          </section>
        ) : null}

        <section className="surface p-5">
          <div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-lg">Pagamento</h3><PaymentBadge order={order} /></div>
          {awaitingCard ? (
            <p className="mt-2 text-sm leading-6 text-ink/75">Il cliente non ha completato il pagamento online. Se lo completa, l’ordine si conferma da solo.</p>
          ) : null}
          {!isPaid && isOpen ? (
            <button type="button" className="btn btn-outline mt-3 w-full" disabled={disabled} onClick={() => void onChange({ markPaid: true })}><Check size={17} /> Ho ricevuto {formatPrice(order.total)}</button>
          ) : null}
          {order.paymentNote ? <p className="mt-3 break-words text-xs leading-5 text-ink/70">{order.paymentNote}</p> : null}
        </section>

        {!pickup && (stage === 'shipped' || stage === 'delivered') ? (
          <section className="surface p-5">
            <label className="grid gap-2 text-sm font-semibold"><span className="flex items-center gap-2"><Truck size={17} className="text-oud" /> Codice di tracciamento</span>
              <input className="field font-normal" value={tracking} onChange={(event) => setTracking(event.target.value)} />
            </label>
            <button type="button" className="btn btn-outline mt-3 w-full" disabled={disabled || tracking === (order.trackingCode ?? '')} onClick={() => void onChange({ trackingCode: tracking })}>Salva codice</button>
          </section>
        ) : null}

        <section className="surface p-5">
          <label className="grid gap-2 text-sm font-semibold">Appunti del negozio
            <textarea className="field font-normal" rows={3} maxLength={1200} value={notes} onChange={(event) => setNotes(event.target.value)} />
            <span className="font-normal text-ink/70">Li vedi solo tu.</span>
          </label>
          <button type="button" className="btn btn-outline mt-3 w-full" disabled={disabled || notes === (order.internalNotes ?? '')} onClick={() => void onChange({ internalNotes: notes })}>Salva appunti</button>
        </section>

        {stage !== 'cancelled' && stage !== 'refunded' ? (
          <details className="surface p-5">
            <summary className="cursor-pointer text-sm font-semibold">{isPaid ? 'Correggi o rimborsa' : 'Correggi o annulla'}</summary>
            <div className="mt-4 grid gap-4">
              {earlier.length ? (
                <label className="grid gap-2 text-sm font-semibold">Torna a una fase precedente
                  <select className="field font-normal" value="" disabled={disabled} onChange={(event) => void onChange({ stage: event.target.value as SettableStage, notifyCustomer: false })}>
                    <option value="" disabled>Scegli la fase</option>
                    {earlier.map((entry) => <option key={entry} value={entry}>{stageLabel(entry, order.deliveryMethod)}</option>)}
                  </select>
                  <span className="font-normal text-ink/70">Il cliente non riceve email.</span>
                </label>
              ) : null}
              {closing ? (
                <div className="grid gap-3 rounded-xl bg-oud/8 p-4 text-sm">
                  <p className="flex gap-2"><AlertTriangle size={18} className="shrink-0 text-oud" /><span>
                    {!isPaid ? 'L’ordine viene annullato e i prodotti tornano disponibili. Non si può riaprire.'
                      : isCard ? `${formatPrice(order.total)} tornano sulla carta del cliente, che riceve un’email. Non si può annullare.`
                      : `Restituisci tu ${formatPrice(order.total)} al cliente: qui l’ordine viene segnato come rimborsato e il cliente riceve un’email. Non si può annullare.`}
                  </span></p>
                  <button type="button" className="btn btn-primary" disabled={disabled} onClick={() => void (isPaid ? onRefund(!isCard) : onChange({ stage: 'cancelled' }))}>{isPaid ? 'Sì, rimborsa' : 'Sì, annulla l’ordine'}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setClosing(false)}>Lascia com’è</button>
                </div>
              ) : (
                <button type="button" className="btn btn-outline" onClick={() => setClosing(true)}>{isPaid ? <><RotateCcw size={16} /> Rimborsa</> : <><XCircle size={16} /> Annulla l’ordine</>}</button>
              )}
            </div>
          </details>
        ) : null}
      </div>
    </div>
  );
}

export function StageSummary({ order }: { order: AdminOrder }) {
  const stage = getOrderStage(order);
  return (
    <>
      {stage === 'cancelled' || stage === 'refunded' || stage === 'payment'
        ? <p className="text-center font-semibold text-lg">{stageLabel(stage, order.deliveryMethod)}</p>
        : <OrderProgress stage={stage} delivery={order.deliveryMethod} history={order.history} />}
      <p className="mt-3 text-center text-xs text-ink/70">Ricevuto il {new Date(order.createdAt).toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' })}</p>
    </>
  );
}
