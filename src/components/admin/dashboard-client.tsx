'use client';

import Link from 'next/link';
import { ArrowRight, CheckCircle2, ClipboardCheck, PackageCheck, PackageOpen, Truck } from 'lucide-react';
import { formatPrice } from '@/lib/cart/store';
import { getOrderStage, orderCode, stageLabel, type OrderStage } from '@/lib/orders/workflow';
import { AdminHeading, LoadError } from './admin-ui';
import { isAwaitingCard, PaymentBadge } from './order-detail';
import { isCollected, reloadOrders, useAdminOrders } from './use-admin-orders';
import { LOW_STOCK, useAdminProducts } from './use-admin-products';

const DAY = 86_400_000;

export function DashboardClient() {
  const { orders, error, updatedAt } = useAdminOrders();
  const { products, error: productsError, isLoading: isLoadingProducts, reload } = useAdminProducts();

  const count = (...stages: OrderStage[]) => orders.filter((order) => stages.includes(getOrderStage(order)) && !isAwaitingCard(order)).length;
  const tasks = [
    { queue: 'payment', icon: ClipboardCheck, label: 'da confermare', total: count('payment') },
    { queue: 'prepare', icon: PackageOpen, label: 'da preparare', total: count('to_prepare', 'preparing') },
    { queue: 'ready', icon: PackageCheck, label: 'pronti da spedire o ritirare', total: count('ready') },
    { queue: 'shipped', icon: Truck, label: 'in viaggio', total: count('shipped') }
  ];
  const now = updatedAt?.getTime() ?? 0;
  const collected = orders.filter(isCollected);
  const income = (from: number, to: number) => collected
    .filter((order) => { const age = now - new Date(order.createdAt).getTime(); return age >= from * DAY && age < to * DAY; })
    .reduce((sum, order) => sum + order.total, 0);
  const month = income(0, 30);
  const previous = income(30, 60);
  const lowStock = products.filter((product) => product.stock <= LOW_STOCK).sort((a, b) => a.stock - b.stock);

  const sold = new Map<string, number>();
  collected.forEach((order) => order.items.forEach((item) => { const name = item.productName ?? item.productId; sold.set(name, (sold.get(name) ?? 0) + item.quantity); }));
  const bestSellers = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <>
      <AdminHeading title="Oggi in negozio" detail={updatedAt ? `Aggiornato alle ${updatedAt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}. Si aggiorna da solo.` : 'Sto leggendo gli ordini…'} />
      {error ? <LoadError what="Ordini non aggiornati" message={error} onRetry={() => void reloadOrders()} /> : null}

      <nav aria-label="Ordini da seguire" className="surface mt-6 grid divide-y divide-ink/10 overflow-hidden sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4">
        {tasks.map(({ queue, icon: Icon, label, total }) => (
          <Link key={queue} href={`/admin/orders?coda=${queue}`} className={`group flex items-center gap-4 p-5 transition-colors hover:bg-mist ${updatedAt && !total ? 'text-ink/65' : ''}`}>
            <Icon size={24} className={total ? 'text-oud' : ''} aria-hidden="true" />
            <span className="min-w-0 flex-1"><span className="block text-3xl font-bold tabular-nums">{updatedAt ? total : '–'}</span><span className="text-sm">{label}</span></span>
            <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <section className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="font-semibold text-lg">Ultimi ordini</h2><Link href="/admin/orders" className="boutique-text-link">Tutti gli ordini</Link></div>
          <ul className="mt-2 divide-y divide-ink/10">
            {orders.slice(0, 6).map((order) => (
              <li key={order.id}>
                <Link href={`/admin/orders?ordine=${order.id}`} className="flex min-h-16 items-center gap-3 py-3 text-sm hover:text-oud">
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{order.customer.fullName || 'Cliente'}</span><span className="text-ink/70">{stageLabel(getOrderStage(order), order.deliveryMethod)} · {orderCode(order.id)}</span></span>
                  <PaymentBadge order={order} />
                  <span className="w-20 text-right font-semibold tabular-nums">{formatPrice(order.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
          {updatedAt && !orders.length ? <p className="py-6 text-sm text-ink/70">Il primo ordine comparirà qui.</p> : null}
        </section>

        <div className="grid content-start gap-6">
          <section className="surface p-5 sm:p-6">
            <h2 className="font-semibold text-lg">Incasso degli ultimi 30 giorni</h2>
            <p className="mt-2 text-3xl font-bold tabular-nums">{updatedAt ? formatPrice(month) : '–'}</p>
            <p className="mt-1 text-sm text-ink/70">Solo ordini pagati, esclusi i rimborsi.{previous ? ` Nei 30 giorni prima: ${formatPrice(previous)}.` : ''}</p>
          </section>

          <section className="surface p-5 sm:p-6">
            <h2 className="font-semibold text-lg">Da riordinare</h2>
            {productsError ? <LoadError what="Magazzino non caricato" message={productsError} onRetry={() => void reload()} /> : null}
            <ul className="mt-2 divide-y divide-ink/10 text-sm">
              {lowStock.slice(0, 5).map((product) => <li key={product.id} className="flex justify-between gap-3 py-2.5"><span>{product.name}</span><span className="shrink-0 font-semibold">{product.stock <= 0 ? 'Esaurito' : product.stock === 1 ? '1 pezzo' : `${product.stock} pezzi`}</span></li>)}
            </ul>
            {!isLoadingProducts && !productsError && !lowStock.length ? <p className="mt-2 flex items-center gap-2 text-sm"><CheckCircle2 size={17} className="text-emerald-700" /> Nessun prodotto sta finendo.</p> : null}
            {lowStock.length ? <Link href="/admin/inventory" className="boutique-text-link mt-2">Apri il magazzino{lowStock.length > 5 ? ` (${lowStock.length})` : ''}</Link> : null}
          </section>

          {bestSellers.length ? (
            <section className="surface p-5 sm:p-6">
              <h2 className="font-semibold text-lg">I più venduti</h2>
              <ol className="mt-2 divide-y divide-ink/10 text-sm">
                {bestSellers.map(([name, quantity]) => <li key={name} className="flex justify-between gap-3 py-2.5"><span>{name}</span><span className="shrink-0 font-semibold">{quantity} {quantity === 1 ? 'venduto' : 'venduti'}</span></li>)}
              </ol>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
