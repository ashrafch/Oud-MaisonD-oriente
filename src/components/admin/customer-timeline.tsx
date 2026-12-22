'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ChevronDown, Mail, Phone, Search } from 'lucide-react';
import { formatPrice } from '@/lib/cart/store';
import { getOrderStage, orderCode, stageLabel } from '@/lib/orders/workflow';
import type { AdminOrder } from '@/lib/supabase/orders';
import { AdminHeading, EmptyState, FilterTabs, LoadError } from './admin-ui';
import { isCollected, reloadOrders, useAdminOrders } from './use-admin-orders';

type Sort = 'recent' | 'value';
const date = (value: string) => new Date(value).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export function CustomerTimeline() {
  const { orders, isLoading, error, updatedAt } = useAdminOrders();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort>('recent');

  const customers = useMemo(() => {
    const byEmail = new Map<string, AdminOrder[]>();
    orders.forEach((order) => byEmail.set(order.customer.email, [...(byEmail.get(order.customer.email) ?? []), order]));
    return [...byEmail].map(([email, list]) => ({
      email,
      orders: list,
      customer: list[0].customer,
      spent: list.filter(isCollected).reduce((sum, order) => sum + order.total, 0)
    }));
  }, [orders]);

  const term = search.trim().toLowerCase();
  const visible = customers
    .filter(({ email, customer }) => `${customer.fullName} ${email} ${customer.phone}`.toLowerCase().includes(term))
    .sort((a, b) => (sort === 'value' ? b.spent - a.spent : b.orders[0].createdAt.localeCompare(a.orders[0].createdAt)));

  return (
    <section>
      <AdminHeading title="Clienti" detail="Chi ha ordinato, quanto ha speso e come contattarlo." />
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={17} />
          <input type="search" aria-label="Cerca un cliente" className="field w-full !pl-11" placeholder="Nome, email o telefono" value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        <FilterTabs label="Ordina i clienti" value={sort} onChange={setSort} tabs={[{ id: 'recent', label: 'Più recenti' }, { id: 'value', label: 'Chi spende di più' }]} />
      </div>
      {error ? <LoadError what="Clienti non aggiornati" message={error} onRetry={() => void reloadOrders()} /> : null}
      <div className="mt-5 grid gap-3">
        {!updatedAt && isLoading ? [0, 1, 2].map((item) => <div key={item} className="h-24 animate-pulse rounded-[20px] bg-ink/5" />) : null}
        {visible.map(({ email, customer, orders: list, spent }) => (
          <details key={email} className="surface group">
            <summary className="flex cursor-pointer list-none items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-lg leading-tight">{customer.fullName || email}</h2>
                <p className="mt-1 text-sm text-ink/70">{list.length} {list.length === 1 ? 'ordine' : 'ordini'} · ultimo il {date(list[0].createdAt)}</p>
              </div>
              <p className="text-right"><span className="block text-lg font-bold tabular-nums">{formatPrice(spent)}</span><span className="text-xs text-ink/70">speso</span></p>
              <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <div className="border-t border-ink/10 p-5 pt-4">
              <div className="flex flex-wrap gap-2">
                <a className="chip" href={`mailto:${email}`}><Mail size={16} /> {email}</a>
                {customer.phone ? <a className="chip" href={`tel:${customer.phone.replace(/[^\d+]/g, '')}`}><Phone size={16} /> {customer.phone}</a> : null}
              </div>
              <ul className="mt-3 divide-y divide-ink/10">
                {list.map((order) => (
                  <li key={order.id}>
                    <Link href={`/admin/orders?ordine=${order.id}`} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm hover:text-oud">
                      <span><span className="font-semibold">{orderCode(order.id)}</span> · {date(order.createdAt)}</span>
                      <span className="text-right">{stageLabel(getOrderStage(order), order.deliveryMethod)} · <span className="tabular-nums">{formatPrice(order.total)}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        ))}
        {updatedAt && !visible.length ? <EmptyState title={term ? 'Nessun cliente trovato' : 'Ancora nessun cliente'} detail={term ? undefined : 'I clienti compaiono qui dopo il primo ordine.'} /> : null}
      </div>
    </section>
  );
}
