'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Download, Plus, Search, Store, Truck } from 'lucide-react';
import { downloadCsv } from '@/lib/admin/csv';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { getOrderStage, isOpenStage, nextStep, orderCode, stageLabel, type OrderStage } from '@/lib/orders/workflow';
import type { AdminOrder } from '@/lib/supabase/orders';
import { AdminModal } from './admin-modal';
import { AdminHeading, EmptyState, FilterTabs, LoadError } from './admin-ui';
import { CreateOrderForm } from './create-order-form';
import { isAwaitingCard, OrderDetail, PaymentBadge, StageSummary, StepForm, type OrderChange } from './order-detail';
import { OrderProgress } from '@/components/orders/order-progress';
import { reloadOrders, replaceOrder, useAdminOrders } from './use-admin-orders';

type Queue = 'todo' | 'card' | 'payment' | 'prepare' | 'ready' | 'shipped' | 'done' | 'closed';

const queues: { id: Queue; label: string; stages: OrderStage[] }[] = [
  { id: 'todo', label: 'Aperti', stages: ['payment', 'to_prepare', 'preparing', 'ready', 'shipped'] },
  { id: 'payment', label: 'Da confermare', stages: ['payment'] },
  { id: 'prepare', label: 'Da preparare', stages: ['to_prepare', 'preparing'] },
  { id: 'ready', label: 'Pronti', stages: ['ready'] },
  { id: 'shipped', label: 'In viaggio', stages: ['shipped'] },
  { id: 'done', label: 'Conclusi', stages: ['delivered'] },
  { id: 'card', label: 'Pagamento in corso', stages: ['payment'] },
  { id: 'closed', label: 'Annullati', stages: ['cancelled', 'refunded'] }
];

const PAGE = 20;
// Chi sta ancora pagando con la carta non aspetta nulla dal negozio: sta in una coda a parte.
const inQueue = (id: Queue, order: AdminOrder, stage: OrderStage) =>
  isAwaitingCard(order) ? id === 'card' : id !== 'card' && Boolean(queues.find((entry) => entry.id === id)?.stages.includes(stage));
const isQueue = (value: string | null): value is Queue => queues.some((queue) => queue.id === value);

export function OrdersClient() {
  const router = useRouter();
  const params = useSearchParams();
  const notify = useCartStore((state) => state.notify);
  const { orders, isLoading, error, updatedAt } = useAdminOrders();
  const requested = params.get('coda');
  const queue: Queue = isQueue(requested) ? requested : 'todo';
  const openId = params.get('ordine');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [confirmId, setConfirmId] = useState<string>();

  const openOrder = orders.find((order) => order.id === openId);
  const confirmOrder = orders.find((order) => order.id === confirmId);
  const confirmStep = confirmOrder ? nextStep(getOrderStage(confirmOrder), confirmOrder.deliveryMethod) : null;

  const navigate = (next: { coda?: Queue; ordine?: string }) => {
    const query = new URLSearchParams({ coda: next.coda ?? queue, ...(next.ordine ? { ordine: next.ordine } : {}) });
    router.push(`/admin/orders?${query}`, { scroll: false });
  };

  const staged = useMemo(() => orders.map((order) => ({ order, stage: getOrderStage(order) })), [orders]);
  const term = search.trim().toLowerCase().replace(/^#/, '');
  const visible = useMemo(() => staged.filter(({ order, stage }) => {
    // La ricerca guarda tutti gli ordini: chi cerca un nome non deve sapere in che coda si trova.
    if (!term) return inQueue(queue, order, stage);
    return [order.id, order.customer.fullName, order.customer.email, order.customer.phone, order.trackingCode, ...order.items.map((item) => item.productName)]
      .some((value) => value?.toLowerCase().includes(term));
  }), [queue, staged, term]);

  const exportAll = () => downloadCsv('ordini-oude', [
    ['Codice', 'Data', 'Cliente', 'Email', 'Telefono', 'Prodotti', 'Totale', 'Pagato', 'Stato', 'Consegna', 'Indirizzo', 'CAP', 'Città', 'Tracciamento'],
    ...staged.map(({ order, stage }) => [orderCode(order.id), new Date(order.createdAt).toLocaleDateString('it-IT'), order.customer.fullName, order.customer.email, order.customer.phone,
      order.items.map((item) => `${item.quantity}× ${item.productName ?? 'Prodotto'}`).join(', '), order.total, order.paymentStatus === 'paid' ? 'Sì' : 'No', stageLabel(stage, order.deliveryMethod),
      order.deliveryMethod === 'pickup' ? 'Ritiro' : 'Spedizione', order.customer.address, order.customer.zip, order.customer.city, order.trackingCode])
  ]);

  const request = async (method: 'PATCH' | 'POST', body: object) => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/orders', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const payload = await response.json() as { error?: string; order?: AdminOrder | null; email?: boolean };
      if (!response.ok) throw new Error(payload.error);
      return payload;
    } catch (cause) {
      notify({ title: 'Modifica non salvata', description: cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.', tone: 'warning' });
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const change = async (order: AdminOrder, input: OrderChange) => {
    const result = await request('PATCH', { orderId: order.id, ...input });
    if (!result) return false;
    setConfirmId(undefined);
    const updated = result.order ?? order;
    if (result.order) replaceOrder(result.order); else void reloadOrders();
    notify({
      title: input.stage || input.markPaid ? `${updated.customer.fullName}: ${stageLabel(getOrderStage(updated), updated.deliveryMethod).toLowerCase()}` : 'Salvato',
      description: result.email === true ? 'Il cliente è stato avvisato via email.' : result.email === false ? 'Email non inviata: avvisa tu il cliente.' : undefined,
      tone: result.email === false ? 'warning' : 'success'
    });
    return true;
  };

  const refund = async (order: AdminOrder, manual: boolean) => {
    const result = await request('POST', { action: 'refund', orderId: order.id, manual });
    if (!result) return false;
    await reloadOrders();
    notify({ title: 'Ordine rimborsato', description: 'I prodotti sono di nuovo disponibili.', tone: 'success' });
    return true;
  };

  const advance = (order: AdminOrder) => {
    const step = nextStep(getOrderStage(order), order.deliveryMethod);
    if (!step) return;
    if (step.emailsCustomer) setConfirmId(order.id);
    else void change(order, { stage: step.stage });
  };

  return (
    <section>
      <AdminHeading title="Ordini" detail="Ogni ordine mostra a che punto è e un solo pulsante: il passo successivo.">
        <button type="button" className="btn btn-outline" disabled={!orders.length} onClick={exportAll}><Download size={17} /> Scarica per Excel</button>
        <button type="button" className="btn btn-primary" onClick={() => setIsCreating(true)}><Plus size={17} /> Nuovo ordine</button>
      </AdminHeading>

      <label className="relative mt-6 block max-w-lg">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={17} />
        <input type="search" aria-label="Cerca un ordine" className="field w-full !pl-11" placeholder="Nome, codice ordine, profumo…" value={search} onChange={(event) => { setSearch(event.target.value); setLimit(PAGE); }} />
      </label>

      {term ? <p className="mt-5 text-sm" role="status">{visible.length} {visible.length === 1 ? 'risultato' : 'risultati'} tra tutti gli ordini</p> : (
        <div className="mt-4">
          <FilterTabs
            label="Filtra gli ordini"
            value={queue}
            onChange={(id) => { setLimit(PAGE); navigate({ coda: id }); }}
            tabs={queues
              .map(({ id, label }) => ({ id, label, count: updatedAt ? staged.filter((entry) => inQueue(id, entry.order, entry.stage)).length : undefined }))
              .filter((tab) => tab.id !== 'card' || tab.count || queue === 'card')}
          />
        </div>
      )}

      {error ? <LoadError what={updatedAt ? 'Elenco non aggiornato' : 'Ordini non caricati'} message={error} onRetry={() => void reloadOrders()} /> : null}

      <div className="mt-5 grid gap-3">
        {!updatedAt && isLoading ? [0, 1, 2].map((item) => <div key={item} className="h-40 animate-pulse rounded-[20px] bg-ink/5" />) : null}
        {visible.slice(0, limit).map(({ order, stage }) => (
          <OrderRow key={order.id} order={order} stage={stage} disabled={isSaving} onOpen={() => navigate({ ordine: order.id })} onAdvance={() => advance(order)} />
        ))}
        {updatedAt && !visible.length ? <EmptyState title={term ? 'Nessun ordine trovato' : 'Niente da fare qui'} detail={term ? 'Prova con il codice o con un’altra parte del nome.' : 'Quando arriva un ordine in questa fase lo trovi qui.'} /> : null}
        {visible.length > limit ? <button type="button" className="btn btn-outline mx-auto mt-2" onClick={() => setLimit((current) => current + PAGE)}>Mostra altri ordini</button> : null}
      </div>

      <AdminModal isOpen={Boolean(openOrder)} title={openOrder ? `Ordine ${orderCode(openOrder.id)}` : 'Ordine'} size="xl" onClose={() => navigate({})}>
        {openOrder ? (
          <>
            <div className="surface mb-5 hidden p-5 lg:block"><StageSummary order={openOrder} /></div>
            <OrderDetail key={openOrder.id} order={openOrder} disabled={isSaving} onChange={(input) => change(openOrder, input)} onRefund={(manual) => refund(openOrder, manual)} />
          </>
        ) : null}
      </AdminModal>

      <AdminModal isOpen={Boolean(confirmOrder && confirmStep)} title={confirmStep?.label ?? ''} size="md" onClose={() => setConfirmId(undefined)}>
        {confirmOrder && confirmStep ? (
          <>
            <p className="mb-2 font-semibold">{confirmOrder.customer.fullName} · {orderCode(confirmOrder.id)}</p>
            <StepForm order={confirmOrder} step={confirmStep} disabled={isSaving} onChange={(input) => change(confirmOrder, input)} />
          </>
        ) : null}
      </AdminModal>

      <AdminModal isOpen={isCreating} title="Nuovo ordine" description="Per chi ordina al telefono, su WhatsApp o in negozio." size="xl" onClose={() => setIsCreating(false)}>
        <CreateOrderForm onCreated={(orderId) => { setIsCreating(false); void reloadOrders().then(() => navigate({ coda: 'todo', ordine: orderId })); }} />
      </AdminModal>
    </section>
  );
}

function OrderRow({ order, stage, disabled, onOpen, onAdvance }: { order: AdminOrder; stage: OrderStage; disabled: boolean; onOpen: () => void; onAdvance: () => void }) {
  const step = isAwaitingCard(order) ? null : nextStep(stage, order.deliveryMethod);
  const DeliveryIcon = order.deliveryMethod === 'pickup' ? Store : Truck;
  const products = order.items.map((item) => `${item.quantity}× ${item.productName ?? 'Prodotto'}`).join(', ');

  return (
    <article className="surface relative grid gap-4 p-5 transition-shadow hover:shadow-soft xl:grid-cols-[minmax(0,1fr)_minmax(380px,1.1fr)_230px] xl:items-center">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="font-semibold text-lg leading-tight">
            <button type="button" className="text-left after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-saffron" onClick={onOpen}>{order.customer.fullName || 'Cliente'}</button>
          </h2>
          <PaymentBadge order={order} />
        </div>
        <p className="mt-1 truncate text-sm" title={products}>{products}</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/70">
          <DeliveryIcon size={15} aria-hidden="true" /> {order.deliveryMethod === 'pickup' ? 'Ritiro' : order.customer.city || 'Spedizione'} · {new Date(order.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })} · {orderCode(order.id)}
        </p>
      </div>
      {stage === 'payment' || !isOpenStage(stage) ? (
        <p className="text-sm font-semibold text-ink/75">{isAwaitingCard(order) ? 'In attesa del pagamento online' : stageLabel(stage, order.deliveryMethod)}</p>
      ) : <OrderProgress stage={stage} delivery={order.deliveryMethod} compact />}
      <div className="relative z-[1] flex items-center justify-between gap-3 xl:flex-col xl:items-stretch xl:text-right">
        <p className="text-lg font-bold tabular-nums">{formatPrice(order.total)}</p>
        {step ? <button type="button" className="btn btn-primary !px-4" disabled={disabled} onClick={onAdvance}>{step.label} <ArrowRight size={16} /></button> : null}
      </div>
    </article>
  );
}
