'use client';

import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, Copy, Download, Eye, EyeOff, ImagePlus, ListChecks, Percent, Plus, Search, Trash2 } from 'lucide-react';
import { AdminModal } from '@/components/admin/admin-modal';
import { downloadCsv } from '@/lib/admin/csv';
import { categories as baseCategories } from '@/data/catalog';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';
import { AdminHeading, EmptyState, FilterTabs, LoadError } from './admin-ui';
import { LOW_STOCK, useAdminProducts } from './use-admin-products';

type Draft = {
  name: string; slug: string; brand: string; price: string; compareAtPrice: string; stock: string; categories: string[];
  image: string; intensity: string; duration: string; gender: Product['gender']; tags: string[]; visible: boolean;
  shortDescription: string; top: string; heart: string; base: string; seoTitle: string; seoDescription: string;
};
type Filter = 'all' | 'visible' | 'hidden';
type CategoryOption = { slug: string; name: string };

const noImage = '/brand/oude-logo.jpg';
const labels = [
  { tag: 'bestseller', label: 'Bestseller' },
  { tag: 'nuovo', label: 'Nuovo arrivo' },
  { tag: 'gift', label: 'Idea regalo' }
];
const emptyDraft: Draft = {
  name: '', slug: '', brand: '', price: '', compareAtPrice: '', stock: '10', categories: [], image: noImage, intensity: 'Intenso', duration: '6-8 ore',
  gender: 'unisex', tags: ['nuovo'], visible: true, shortDescription: '', top: '', heart: '', base: '', seoTitle: '', seoDescription: ''
};

const slugify = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const list = (value: string) => value.split(',').map((entry) => entry.trim()).filter(Boolean);
const toNumber = (value: string) => Number(value.replace(',', '.'));
const isHidden = (product: Product) => product.status === 'hidden' || product.status === 'draft';

const draftFrom = (product: Product): Draft => ({
  name: product.name, slug: product.slug, brand: product.brand, price: String(product.price), compareAtPrice: product.compareAtPrice ? String(product.compareAtPrice) : '',
  stock: String(product.stock), categories: product.categories, image: product.image, intensity: product.intensity, duration: product.duration, gender: product.gender,
  tags: product.tags, visible: !isHidden(product), shortDescription: product.shortDescription, top: product.notes.top.join(', '), heart: product.notes.heart.join(', '),
  base: product.notes.base.join(', '), seoTitle: product.seoTitle ?? '', seoDescription: product.seoDescription ?? ''
});

export function ProductManager() {
  const router = useRouter();
  const params = useSearchParams();
  const notify = useCartStore((state) => state.notify);
  const { products, isLoading, error, reload } = useAdminProducts();
  const [categories, setCategories] = useState<CategoryOption[]>(baseCategories);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [copyOf, setCopyOf] = useState<Product>();
  const [isBusy, setIsBusy] = useState(false);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [percent, setPercent] = useState('20');

  const editId = params.get('modifica');
  const isNew = params.get('nuovo') === '1';
  const edited = products.find((product) => product.id === editId);
  const term = search.trim().toLowerCase();
  const visible = useMemo(() => products.filter((product) =>
    (filter === 'all' || (filter === 'hidden') === isHidden(product)) && `${product.name} ${product.brand}`.toLowerCase().includes(term)), [products, filter, term]);

  useEffect(() => {
    fetch('/api/admin/categories', { cache: 'no-store' })
      .then(async (response) => { if (response.ok) setCategories(((await response.json()) as { categories: CategoryOption[] }).categories); })
      .catch(() => undefined);
  }, []);

  const pick = (id: string) => setSelected((current) => (current ?? []).includes(id) ? (current ?? []).filter((entry) => entry !== id) : [...(current ?? []), id]);
  const changeSelected = async (change: { visible: boolean } | { discount: number }, done: string) => {
    if (selected?.length && await send('PATCH', { productIds: selected, ...change }, done)) setSelected(null);
  };
  const discount = Math.round(toNumber(percent));
  const exportAll = () => downloadCsv('prodotti-oude', [
    ['Nome', 'Marchio', 'Prezzo', 'Prezzo prima', 'Pezzi', 'Nel negozio', 'Categorie', 'Intensità', 'Durata', 'Note di testa', 'Note di cuore', 'Note di fondo'],
    ...products.map((product) => [product.name, product.brand, product.price, product.compareAtPrice, product.stock, isHidden(product) ? 'No' : 'Sì', product.categories.join(', '), product.intensity, product.duration, product.notes.top.join(', '), product.notes.heart.join(', '), product.notes.base.join(', ')])
  ]);

  const open = (query: string) => router.push(`/admin/products${query}`, { scroll: false });
  const close = () => { setCopyOf(undefined); open(''); };

  const send = async (method: 'POST' | 'PATCH' | 'DELETE', body: object, done: string) => {
    setIsBusy(true);
    try {
      const response = await fetch('/api/admin/products', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error);
      await reload();
      notify({ title: done, tone: 'success' });
      return true;
    } catch (cause) {
      notify({ title: 'Non salvato', description: cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.', tone: 'warning' });
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <section>
      <AdminHeading title="Prodotti" detail="Tocca un prodotto per modificarlo. Quelli nascosti restano qui ma non si vedono nel negozio.">
        <button type="button" className="btn btn-outline" disabled={!products.length} onClick={exportAll}><Download size={17} /> Scarica per Excel</button>
        <button type="button" className="btn btn-outline" aria-pressed={selected !== null} disabled={!products.length} onClick={() => setSelected(selected ? null : [])}><ListChecks size={17} /> {selected ? 'Annulla' : 'Seleziona'}</button>
        <button type="button" className="btn btn-primary" onClick={() => open('?nuovo=1')}><Plus size={17} /> Nuovo prodotto</button>
      </AdminHeading>
      <label className="relative mt-6 block max-w-md">
        <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={17} />
        <input type="search" aria-label="Cerca un prodotto" className="field w-full !pl-11" placeholder="Nome o marchio" value={search} onChange={(event) => setSearch(event.target.value)} />
      </label>
      <div className="mt-4">
        <FilterTabs label="Filtra i prodotti" value={filter} onChange={setFilter} tabs={[
          { id: 'all', label: 'Tutti', count: products.length },
          { id: 'visible', label: 'Nel negozio', count: products.filter((product) => !isHidden(product)).length },
          { id: 'hidden', label: 'Nascosti', count: products.filter(isHidden).length }
        ]} />
      </div>
      {error ? <LoadError what="Prodotti non caricati" message={error} onRetry={() => void reload()} /> : null}
      {isLoading && !products.length ? <div className="mt-5 h-64 animate-pulse rounded-[20px] bg-ink/5" /> : null}

      <ul className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {visible.map((product) => (
          <li key={product.id} className={`surface relative flex items-center gap-4 p-3 transition-shadow hover:shadow-soft ${selected?.includes(product.id) ? '!border-oud ring-1 ring-oud' : ''}`}>
            <span className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist ${isHidden(product) ? 'opacity-50' : ''}`}><Image src={product.image} alt="" fill sizes="80px" className="object-cover" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold leading-tight"><button type="button" className="text-left after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-saffron" aria-pressed={selected ? selected.includes(product.id) : undefined} onClick={() => (selected ? pick(product.id) : open(`?modifica=${product.id}`))}>{product.name}</button></h2>
              <p className="mt-0.5 text-sm text-ink/70">{product.brand}</p>
              <p className="mt-1 text-sm"><strong>{formatPrice(product.price)}</strong>{product.compareAtPrice && product.compareAtPrice > product.price ? <s className="ml-1.5 text-ink/60"><span className="sr-only">prima </span>{formatPrice(product.compareAtPrice)}</s> : null} · <span className={product.stock <= LOW_STOCK ? 'font-semibold text-oud' : ''}>{product.stock <= 0 ? 'Esaurito' : product.stock === 1 ? '1 pezzo' : `${product.stock} pezzi`}</span>{isHidden(product) ? ' · Nascosto' : ''}</p>
            </div>
            {selected ? <span aria-hidden="true" className={`mr-2 grid h-7 w-7 shrink-0 place-items-center rounded-full border ${selected.includes(product.id) ? 'border-oud bg-oud text-cream' : 'border-ink/30'}`}>{selected.includes(product.id) ? <Check size={16} /> : null}</span> : <button type="button" className="icon-btn relative z-[1]" disabled={isBusy} title={isHidden(product) ? 'Mostra nel negozio' : 'Nascondi dal negozio'} aria-label={`${isHidden(product) ? 'Mostra' : 'Nascondi'} ${product.name}`} onClick={() => void send('PATCH', { productId: product.id, visible: isHidden(product) }, isHidden(product) ? 'Ora è nel negozio' : 'Nascosto dal negozio')}>
              {isHidden(product) ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>}
          </li>
        ))}
      </ul>
      {!isLoading && !error && !visible.length ? <EmptyState title="Nessun prodotto qui" detail="Cambia filtro o cerca un altro nome." /> : null}

      {selected ? (
        <div role="region" aria-label="Azioni sui prodotti scelti" className="surface sticky bottom-4 z-20 mt-6 flex flex-wrap items-center gap-3 p-4 shadow-soft">
          <p className="mr-auto font-semibold" role="status">{selected.length ? `${selected.length} ${selected.length === 1 ? 'prodotto scelto' : 'prodotti scelti'}` : 'Tocca i prodotti da cambiare'}</p>
          <button type="button" className="btn btn-ghost !px-2 underline underline-offset-4" onClick={() => setSelected(visible.map((product) => product.id))}>Tutti i {visible.length} in elenco</button>
          <button type="button" className="btn btn-outline" disabled={isBusy || !selected.length} onClick={() => void changeSelected({ visible: true }, 'Ora sono nel negozio')}><Eye size={16} /> Mostra</button>
          <button type="button" className="btn btn-outline" disabled={isBusy || !selected.length} onClick={() => void changeSelected({ visible: false }, 'Nascosti dal negozio')}><EyeOff size={16} /> Nascondi</button>
          <span className="flex items-center gap-2">
            <label className="relative"><span className="sr-only">Percentuale di sconto</span><input className="field w-20 !pr-8 text-right" inputMode="numeric" value={percent} onChange={(event) => setPercent(event.target.value)} /><Percent size={14} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink/60" /></label>
            <button type="button" className="btn btn-primary" disabled={isBusy || !selected.length || !(discount >= 1 && discount <= 80)} onClick={() => { if (window.confirm(`Scontare del ${discount}% ${selected.length} prodotti? Il prezzo pieno resta visibile barrato.`)) void changeSelected({ discount }, `Sconto del ${discount}% applicato`); }}>Sconta</button>
            <button type="button" className="btn btn-outline" disabled={isBusy || !selected.length} onClick={() => void changeSelected({ discount: 0 }, 'Tornati al prezzo pieno')}>Togli sconto</button>
          </span>
        </div>
      ) : null}

      <AdminModal isOpen={isNew || Boolean(edited)} title={edited ? edited.name : 'Nuovo prodotto'} size="xl" onClose={close}>
        {isNew || edited ? (
          <ProductForm
            key={edited?.id ?? copyOf?.id ?? 'new'}
            categories={categories}
            initial={edited ? draftFrom(edited) : copyOf ? { ...draftFrom(copyOf), name: `${copyOf.name} copia`, slug: `${copyOf.slug}-copia`, visible: false } : emptyDraft}
            isBusy={isBusy}
            onSave={async (product) => { if (await send('POST', { ...product, id: edited?.id ?? '' }, edited ? 'Prodotto salvato' : 'Prodotto creato')) close(); }}
            extra={edited ? (
              <div className="flex flex-wrap gap-2 border-t border-ink/10 pt-4">
                <button type="button" className="btn btn-ghost" onClick={() => { setCopyOf(edited); open('?nuovo=1'); }}><Copy size={16} /> Crea una copia</button>
                <button type="button" className="btn btn-ghost" disabled={isBusy} onClick={() => { if (window.confirm(`Eliminare ${edited.name}? Per toglierlo solo dal negozio basta nasconderlo.`)) void send('DELETE', { productId: edited.id }, 'Prodotto eliminato').then((ok) => { if (ok) close(); }); }}><Trash2 size={16} /> Elimina</button>
              </div>
            ) : null}
          />
        ) : null}
      </AdminModal>
    </section>
  );
}

function ProductForm({ initial, categories, isBusy, onSave, extra }: { initial: Draft; categories: CategoryOption[]; isBusy: boolean; onSave: (product: Omit<Product, 'id'>) => Promise<void>; extra?: React.ReactNode }) {
  const notify = useCartStore((state) => state.notify);
  const [draft, setDraft] = useState(initial);
  const [isUploading, setIsUploading] = useState(false);
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));
  const toggle = (field: 'categories' | 'tags', value: string) => set({ [field]: draft[field].includes(value) ? draft[field].filter((entry) => entry !== value) : [...draft[field], value] });

  const field = (key: { [K in keyof Draft]: Draft[K] extends string ? K : never }[keyof Draft], label: string, options: React.InputHTMLAttributes<HTMLInputElement> & { hint?: string } = {}) => {
    const { hint, ...props } = options;
    return (
      <label className="grid content-start gap-1.5 text-sm font-semibold">{label}
        <input className="field min-w-0 font-normal" value={draft[key]} onChange={(event) => set({ [key]: event.target.value })} {...props} />
        {hint ? <span className="font-normal text-ink/70">{hint}</span> : null}
      </label>
    );
  };

  const upload = async (file?: File) => {
    if (!file) return;
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch('/api/admin/upload', { method: 'POST', body: form });
      const payload = await response.json() as { url?: string; error?: string };
      if (!response.ok || !payload.url) throw new Error(payload.error);
      set({ image: payload.url });
    } catch (cause) {
      notify({ title: 'Foto non caricata', description: cause instanceof Error && cause.message ? cause.message : 'Usa JPEG, PNG o WebP fino a 5 MB.', tone: 'warning' });
    } finally {
      setIsUploading(false);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const price = toNumber(draft.price);
    if (!(price > 0)) { notify({ title: 'Controlla il prezzo', tone: 'warning' }); return; }
    if (!draft.categories.length) { notify({ title: 'Scegli almeno una categoria', tone: 'warning' }); return; }
    const name = draft.name.trim();
    void onSave({
      name, slug: draft.slug || slugify(name), brand: draft.brand.trim(), price, compareAtPrice: toNumber(draft.compareAtPrice) || undefined, stock: Number(draft.stock) || 0,
      status: draft.visible ? 'published' : 'hidden', category: draft.categories[0], categories: draft.categories, image: draft.image, intensity: draft.intensity,
      duration: draft.duration.trim(), gender: draft.gender, tags: draft.tags, shortDescription: draft.shortDescription.trim(),
      seoTitle: draft.seoTitle.trim() || name, seoDescription: draft.seoDescription.trim() || draft.shortDescription.trim().slice(0, 500),
      notes: { top: list(draft.top), heart: list(draft.heart), base: list(draft.base) }
    });
  };

  return (
    <form className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]" onSubmit={submit}>
      <div className="grid content-start gap-4">
        <span className="relative aspect-square w-full overflow-hidden rounded-[20px] bg-mist"><Image src={draft.image} alt="Foto del prodotto" fill sizes="280px" className="object-cover" /></span>
        <label className="btn btn-outline cursor-pointer"><ImagePlus size={17} /> {isUploading ? 'Caricamento…' : 'Cambia foto'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={isUploading} onChange={(event) => void upload(event.target.files?.[0])} /></label>
        <label className="surface flex min-h-12 items-center gap-3 px-4 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-oud" checked={draft.visible} onChange={(event) => set({ visible: event.target.checked })} /> Visibile nel negozio</label>
      </div>

      <div className="grid content-start gap-5">
        <section className="surface grid gap-4 p-5 sm:grid-cols-2">
          {field('name', 'Nome', { required: true, minLength: 2 })}
          {field('brand', 'Marchio', { required: true })}
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
            {field('price', 'Prezzo (€)', { required: true, inputMode: 'decimal' })}
            {field('compareAtPrice', 'Prezzo prima (€)', { inputMode: 'decimal', hint: 'Solo se è in sconto: appare barrato.' })}
            {field('stock', 'Pezzi', { required: true, inputMode: 'numeric', pattern: '[0-9]+' })}
          </div>
        </section>

        <section className="surface grid gap-5 p-5">
          <fieldset><legend className="mb-2 text-sm font-semibold">Dove si trova nel negozio</legend>
            <div className="flex flex-wrap gap-2">{categories.map((category) => <label key={category.slug} className="chip"><input type="checkbox" className="sr-only" checked={draft.categories.includes(category.slug)} onChange={() => toggle('categories', category.slug)} />{category.name}</label>)}</div>
          </fieldset>
          <fieldset><legend className="mb-2 text-sm font-semibold">Etichette</legend>
            <div className="flex flex-wrap gap-2">{labels.map(({ tag, label }) => <label key={tag} className="chip"><input type="checkbox" className="sr-only" checked={draft.tags.includes(tag)} onChange={() => toggle('tags', tag)} />{label}</label>)}</div>
          </fieldset>
        </section>

        <section className="surface grid gap-4 p-5">
          <label className="grid gap-1.5 text-sm font-semibold">Descrizione<textarea required className="field font-normal" rows={4} value={draft.shortDescription} onChange={(event) => set({ shortDescription: event.target.value })} /></label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5 text-sm font-semibold">Per chi
              <select className="field font-normal" value={draft.gender} onChange={(event) => set({ gender: event.target.value as Product['gender'] })}><option value="unisex">Per tutti</option><option value="donna">Donna</option><option value="uomo">Uomo</option></select>
            </label>
            <label className="grid gap-1.5 text-sm font-semibold">Intensità
              <select className="field font-normal" value={draft.intensity} onChange={(event) => set({ intensity: event.target.value })}>{[...new Set(['Morbido', 'Intenso', 'Molto intenso', draft.intensity])].map((value) => <option key={value}>{value}</option>)}</select>
            </label>
            {field('duration', 'Durata')}
          </div>
          <p className="text-sm text-ink/70">Scrivi le note separate da virgole. Gli ingredienti che il sito riconosce diventano le immagini attorno al profumo.</p>
          <div className="grid gap-4 sm:grid-cols-3">{field('top', 'Note di testa')}{field('heart', 'Note di cuore')}{field('base', 'Note di fondo')}</div>
        </section>

        <details className="surface p-5">
          <summary className="cursor-pointer text-sm font-semibold">Come appare su Google</summary>
          <div className="mt-4 grid gap-4">
            {field('slug', 'Indirizzo della pagina', { pattern: '[a-z0-9-]*', hint: 'Se lo cambi, i vecchi link a questo prodotto smettono di funzionare.' })}
            {field('seoTitle', 'Titolo')}
            {field('seoDescription', 'Descrizione')}
          </div>
        </details>
        {extra}
        <div className="sticky bottom-0 -mx-4 -mb-4 border-t border-ink/10 bg-cream p-4 sm:-mx-5 sm:-mb-5"><button type="submit" className="btn btn-primary w-full" disabled={isBusy || isUploading}>{isBusy ? 'Salvataggio…' : 'Salva il prodotto'}</button></div>
      </div>
    </form>
  );
}
