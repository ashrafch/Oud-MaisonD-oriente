'use client';

import { useEffect, useState } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { formatPrice, useCartStore, type DeliveryMethod } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';

const emptyCustomer = { fullName: '', email: '', phone: '', address: '', zip: '', city: '', notes: '' };
type CustomerField = keyof typeof emptyCustomer;
const payments = [{ id: 'cash', label: 'Contanti' }, { id: 'bank_transfer', label: 'Bonifico' }, { id: 'manual', label: 'Altro' }] as const;

export function CreateOrderForm({ onCreated }: { onCreated: (orderId: string) => void }) {
  const notify = useCartStore((state) => state.notify);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsError, setProductsError] = useState(false);
  const [search, setSearch] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [customer, setCustomer] = useState(emptyCustomer);
  const [delivery, setDelivery] = useState<DeliveryMethod>('pickup');
  const [payment, setPayment] = useState<(typeof payments)[number]['id']>('cash');
  const [isPaid, setIsPaid] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/admin/products', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setProducts(((await response.json()) as { products: Product[] }).products.filter((product) => product.stock > 0 && product.status !== 'hidden'));
      })
      .catch(() => setProductsError(true));
  }, []);

  const term = search.trim().toLowerCase();
  const matches = term ? products.filter((product) => `${product.name} ${product.brand}`.toLowerCase().includes(term)).slice(0, 8) : [];
  const lines = products.filter((product) => quantities[product.id]);
  const subtotal = lines.reduce((sum, product) => sum + product.price * quantities[product.id], 0);

  const setQuantity = (product: Product, quantity: number) =>
    setQuantities((current) => ({ ...current, [product.id]: Math.max(0, Math.min(product.stock, quantity)) }));

  const input = (field: CustomerField, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="grid gap-1.5 text-sm font-semibold">{label}
      <input className="field min-w-0 font-normal" value={customer[field]} onChange={(event) => setCustomer((current) => ({ ...current, [field]: event.target.value }))} {...props} />
    </label>
  );

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/admin/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          customer: { ...customer, deliveryMethod: delivery },
          items: lines.map((product) => ({ productId: product.id, quantity: quantities[product.id] })),
          paymentMethod: payment,
          paymentStatus: isPaid ? 'paid' : 'manual_pending',
          sendEmail
        })
      });
      const payload = await response.json() as { orderId?: string; error?: string };
      if (!response.ok || !payload.orderId) throw new Error(payload.error);
      notify({ title: 'Ordine creato', tone: 'success' });
      onCreated(payload.orderId);
    } catch (cause) {
      notify({ title: 'Ordine non creato', description: cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.', tone: 'warning' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="grid gap-5 lg:grid-cols-2" onSubmit={(event) => void submit(event)}>
      <section className="surface grid content-start gap-4 p-5">
        <h3 className="font-semibold text-lg">Profumi</h3>
        {productsError ? <p role="alert" className="text-sm text-oud">Catalogo non caricato. Chiudi e riprova.</p> : null}
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={16} />
          <input type="search" aria-label="Cerca un profumo da aggiungere" className="field w-full !pl-11" placeholder="Cerca un profumo da aggiungere" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} />
        </label>
        {matches.length ? (
          <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10">
            {matches.map((product) => (
              <li key={product.id}>
                <button type="button" className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm hover:bg-mist" onClick={() => { setQuantity(product, (quantities[product.id] ?? 0) + 1); setSearch(''); }}>
                  <span><span className="font-semibold">{product.name}</span><br /><span className="text-ink/70">{product.brand} · {product.stock} disponibili</span></span>
                  <span className="shrink-0">{formatPrice(product.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {lines.map((product) => (
          <div key={product.id} className="flex items-center gap-1 text-sm">
            <span className="min-w-0 flex-1 font-semibold">{product.name}</span>
            <button type="button" className="icon-btn" aria-label={`Togli un ${product.name}`} onClick={() => setQuantity(product, quantities[product.id] - 1)}><Minus size={15} /></button>
            <span className="w-6 text-center tabular-nums">{quantities[product.id]}</span>
            <button type="button" className="icon-btn" aria-label={`Aggiungi un ${product.name}`} disabled={quantities[product.id] >= product.stock} onClick={() => setQuantity(product, quantities[product.id] + 1)}><Plus size={15} /></button>
            <span className="w-20 text-right tabular-nums">{formatPrice(product.price * quantities[product.id])}</span>
          </div>
        ))}
        <p className="flex justify-between border-t border-ink/10 pt-3 font-semibold"><span>Prodotti{delivery === 'shipping' ? ', spedizione esclusa' : ''}</span><span>{formatPrice(subtotal)}</span></p>
      </section>

      <section className="surface grid content-start gap-4 p-5">
        <h3 className="font-semibold text-lg">Cliente</h3>
        {input('fullName', 'Nome e cognome', { required: true, minLength: 2 })}
        <div className="grid gap-4 sm:grid-cols-2">{input('email', 'Email', { type: 'email', required: true })}{input('phone', 'Telefono', { type: 'tel' })}</div>
        <fieldset className="flex flex-wrap gap-2"><legend className="mb-2 text-sm font-semibold">Consegna</legend>
          {([['pickup', 'Ritiro in boutique'], ['shipping', 'Spedizione']] as const).map(([id, label]) => (
            <label key={id} className="chip"><input type="radio" className="sr-only" name="admin-delivery" checked={delivery === id} onChange={() => setDelivery(id)} />{label}</label>
          ))}
        </fieldset>
        {delivery === 'shipping' ? (
          <>
            {input('address', 'Indirizzo', { required: true })}
            <div className="grid gap-4 sm:grid-cols-[110px_1fr]">{input('zip', 'CAP', { required: true, inputMode: 'numeric' })}{input('city', 'Città', { required: true })}</div>
          </>
        ) : null}
        <fieldset className="flex flex-wrap gap-2"><legend className="mb-2 text-sm font-semibold">Pagamento</legend>
          {payments.map(({ id, label }) => (
            <label key={id} className="chip"><input type="radio" className="sr-only" name="admin-payment" checked={payment === id} onChange={() => setPayment(id)} />{label}</label>
          ))}
        </fieldset>
        <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-oud" checked={isPaid} onChange={(event) => setIsPaid(event.target.checked)} /> Ho già ricevuto i soldi</label>
        <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-oud" checked={sendEmail} onChange={(event) => setSendEmail(event.target.checked)} /> Manda il riepilogo al cliente via email</label>
        <button type="submit" className="btn btn-primary" disabled={isSubmitting || !lines.length}>{isSubmitting ? 'Salvataggio…' : lines.length ? 'Crea l’ordine' : 'Aggiungi almeno un profumo'}</button>
      </section>
    </form>
  );
}
