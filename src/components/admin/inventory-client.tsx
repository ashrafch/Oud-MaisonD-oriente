'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Minus, Plus, Search } from 'lucide-react';
import { useCartStore } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';
import { AdminHeading, EmptyState, FilterTabs, LoadError } from './admin-ui';
import { LOW_STOCK, useAdminProducts } from './use-admin-products';

type Filter = 'all' | 'low' | 'out';
const inFilter: Record<Filter, (product: Product) => boolean> = {
  all: () => true,
  low: (product) => product.stock > 0 && product.stock <= LOW_STOCK,
  out: (product) => product.stock <= 0
};

export function InventoryClient() {
  const { products, setProducts, isLoading, error, reload } = useAdminProducts();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const term = search.trim().toLowerCase();
  const visible = products
    .filter((product) => inFilter[filter](product) && `${product.name} ${product.brand}`.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const tabs = ([['all', 'Tutti'], ['low', 'In esaurimento'], ['out', 'Esauriti']] as const)
    .map(([id, label]) => ({ id, label, count: isLoading ? undefined : products.filter(inFilter[id]).length }));

  return (
    <section>
      <AdminHeading title="Magazzino" detail="Scrivi quanti pezzi hai, oppure usa − e +. Le vendite online scalano da sole." />
      <label className="relative mt-6 block max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={17} />
        <input type="search" aria-label="Cerca un prodotto" className="field w-full !pl-11" placeholder="Nome o marchio" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className="mt-4"><FilterTabs label="Filtra per disponibilità" tabs={tabs} value={filter} onChange={setFilter} /></div>
      {error ? <LoadError what="Magazzino non caricato" message={error} onRetry={() => void reload()} /> : null}
      <div className="surface mt-5 divide-y divide-ink/10 px-4 empty:hidden sm:px-5">
        {visible.map((product) => (
          <StockRow key={product.id} product={product} onSaved={(stock) => setProducts((current) => current.map((entry) => (entry.id === product.id ? { ...entry, stock } : entry)))} />
        ))}
      </div>
      {isLoading && !products.length ? <div className="mt-5 h-64 animate-pulse rounded-[20px] bg-ink/5" /> : null}
      {!isLoading && !error && !visible.length ? <EmptyState title={filter === 'all' ? 'Nessun prodotto trovato' : 'Tutto a posto'} detail={filter === 'all' ? undefined : 'Nessun prodotto in questo elenco.'} /> : null}
    </section>
  );
}

function StockRow({ product, onSaved }: { product: Product; onSaved: (stock: number) => void }) {
  const notify = useCartStore((state) => state.notify);
  const [draft, setDraft] = useState(String(product.stock));
  const [isSaving, setIsSaving] = useState(false);
  const value = Number(draft);
  const isValid = draft.trim() !== '' && Number.isInteger(value) && value >= 0;
  const isDirty = isValid && value !== product.stock;

  useEffect(() => { setDraft(String(product.stock)); }, [product.stock]);

  const save = async () => {
    if (!isDirty || isSaving) return;
    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/inventory', {
        method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId: product.id, stock: value })
      });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error);
      onSaved(value);
      notify({ title: `${product.name}: ${value} ${value === 1 ? 'pezzo' : 'pezzi'}`, tone: 'success' });
    } catch (cause) {
      notify({ title: 'Quantità non salvata', description: cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.', tone: 'warning' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-mist"><Image src={product.image} alt="" fill sizes="48px" className="object-cover" /></span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold leading-tight">{product.name}</p>
        <p className="mt-0.5 text-sm text-ink/70">{product.brand}{product.stock <= 0 ? <strong className="text-oud"> · Esaurito</strong> : product.stock <= LOW_STOCK ? <strong className="text-bark"> · In esaurimento</strong> : null}</p>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className="icon-btn" aria-label={`Un pezzo in meno di ${product.name}`} disabled={!isValid || value <= 0} onClick={() => setDraft(String(value - 1))}><Minus size={16} /></button>
        <input aria-label={`Pezzi di ${product.name}`} className="field w-[72px] !px-2 text-center tabular-nums" inputMode="numeric" value={draft} onChange={(event) => setDraft(event.target.value.replace(/\D/g, ''))} />
        <button type="button" className="icon-btn" aria-label={`Un pezzo in più di ${product.name}`} onClick={() => setDraft(String((isValid ? value : 0) + 1))}><Plus size={16} /></button>
        <button type="submit" className={`btn btn-primary !px-4 ${isDirty ? '' : 'invisible'}`} disabled={!isDirty || isSaving}>Salva</button>
      </div>
    </form>
  );
}
