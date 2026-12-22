'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CircleX, Clock3, MapPin, RotateCcw } from 'lucide-react';
import { OrderProgress } from '@/components/orders/order-progress';
import { boutique, whatsappUrl } from '@/data/boutique';
import { formatPrice } from '@/lib/cart/store';
import { customerStageLabel, type OrderStage } from '@/lib/orders/workflow';
import type { TrackedOrder } from '@/app/api/orders/track/route';

const messages: Record<OrderStage, { shipping: string; pickup: string }> = {
  payment: { shipping: 'Abbiamo ricevuto la richiesta. Ti contattiamo per confermarla e concordare il pagamento.', pickup: 'Abbiamo ricevuto la richiesta. Ti contattiamo per confermarla e concordare il pagamento.' },
  to_prepare: { shipping: 'È confermato: tra poco iniziamo a prepararlo.', pickup: 'È confermato: tra poco iniziamo a prepararlo.' },
  preparing: { shipping: 'Stiamo preparando i tuoi profumi.', pickup: 'Stiamo preparando i tuoi profumi.' },
  ready: { shipping: 'Il pacco è chiuso e aspetta il corriere.', pickup: 'È pronto: puoi passare a ritirarlo in boutique.' },
  shipped: { shipping: 'È in viaggio verso di te.', pickup: 'È in viaggio verso di te.' },
  delivered: { shipping: 'È arrivato. Speriamo ti piaccia.', pickup: 'L’hai ritirato. Speriamo ti piaccia.' },
  cancelled: { shipping: 'Questo ordine è stato annullato.', pickup: 'Questo ordine è stato annullato.' },
  refunded: { shipping: 'Questo ordine è stato rimborsato.', pickup: 'Questo ordine è stato rimborsato.' }
};

export function OrderTracker({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState<TrackedOrder>();
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const search = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/orders/track', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: code.trim(), email: email.trim() }) });
      const payload = await response.json() as { order?: TrackedOrder; error?: string };
      if (!payload.order) throw new Error(payload.error);
      setOrder(payload.order);
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'Connessione non riuscita. Riprova tra poco.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!order) {
    return (
      <form className="surface mt-8 grid max-w-xl gap-5 p-6 sm:p-8" onSubmit={(event) => void search(event)}>
        <label className="grid gap-1.5 text-sm font-semibold">Codice ordine
          <input required className="field !text-base font-normal uppercase placeholder:normal-case" value={code} onChange={(event) => setCode(event.target.value)} placeholder="8 caratteri, per esempio 3F9A21BC" autoComplete="off" />
          <span className="font-normal text-ink/70">Lo trovi nell’email di conferma.</span>
        </label>
        <label className="grid gap-1.5 text-sm font-semibold">Email usata per l’ordine
          <input required type="email" autoComplete="email" className="field !text-base font-normal" value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <p role="alert" className={error ? 'rounded-2xl border border-oud/30 bg-oud/5 p-4 text-sm' : 'hidden'}>{error}</p>
        <button type="submit" className="btn btn-primary" disabled={isLoading}>{isLoading ? 'Cerco…' : 'Mostra lo stato'}</button>
      </form>
    );
  }

  const isClosed = order.stage === 'cancelled' || order.stage === 'refunded';
  const help = whatsappUrl(`Ciao! Vi scrivo per l’ordine ${order.code}.`);
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr]" aria-live="polite">
      <section className="surface p-6 sm:p-8">
        <p className="text-sm text-ink/70">Ordine {order.code} del {new Date(order.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}</p>
        <h2 className="mt-2 flex items-center gap-3 font-serif text-4xl">{isClosed ? <CircleX size={28} className="text-oud" aria-hidden="true" /> : order.stage === 'payment' ? <Clock3 size={28} className="text-saffron" aria-hidden="true" /> : null}{customerStageLabel(order.stage, order.delivery)}</h2>
        <p className="mt-3 leading-7 text-ink/80">{messages[order.stage][order.delivery]}</p>
        {isClosed || order.stage === 'payment' ? null : <div className="mt-8"><OrderProgress stage={order.stage} delivery={order.delivery} history={order.history} audience="customer" /></div>}
        {order.trackingCode && order.stage === 'shipped' ? <p className="mt-8 rounded-2xl bg-mist p-4">Codice del corriere: <strong className="select-all break-all">{order.trackingCode}</strong></p> : null}
        {order.delivery === 'pickup' && order.stage === 'ready' ? <a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-outline mt-6"><MapPin size={17} aria-hidden="true" /> {boutique.address}</a> : null}
      </section>
      <section className="surface h-fit p-6">
        <h2 className="font-serif text-2xl">Cosa hai ordinato</h2>
        <ul className="mt-3 divide-y divide-ink/10">{order.items.map((item) => <li key={item.name} className="flex justify-between gap-3 py-2.5 text-sm"><span>{item.name}</span><span className="text-ink/70">× {item.quantity}</span></li>)}</ul>
        <p className="flex justify-between border-t border-ink/10 pt-3 font-bold"><span>Totale</span><span>{formatPrice(order.total)}</span></p>
        <div className="mt-5 grid gap-2">
          {help ? <a href={help} target="_blank" rel="noreferrer" className="btn btn-outline">Scrivici per questo ordine</a> : <Link href="/contact" className="btn btn-outline">Contatta la boutique</Link>}
          <button type="button" className="btn btn-ghost" onClick={() => setOrder(undefined)}><RotateCcw size={16} aria-hidden="true" /> Cerca un altro ordine</button>
        </div>
      </section>
    </div>
  );
}
