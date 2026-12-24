'use client';

import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/product/product-card';
import { ProductQuickViewDialog } from '@/components/storefront/product-quick-view-dialog';
import { SideSheet } from '@/components/ui/side-sheet';
import { useCartStore } from '@/lib/cart/store';
import { brandsByCount, filterProducts, filtersFromParams, intensities, noFilters, paramsFromFilters, priceRanges, sorts, type CatalogFilters } from '@/lib/catalog/filters';
import { availableNotes, noteFamilies } from '@/lib/scent/families';
import { ingredientSrc } from '@/lib/scent/ingredients';
import type { Category, Product } from '@/types/catalog';

type ListFilter = 'categories' | 'brands' | 'prices' | 'intensities' | 'notes';
type ProductCatalogClientProps = {
  title: string;
  description?: string;
  initialProducts: Product[];
  /** Le categorie tra cui filtrare; non serve nelle pagine che mostrano già una sola categoria. */
  initialCategories?: Category[];
  autoFocusSearch?: boolean;
};

const PAGE = 24;
const shownKey = () => `oude-catalogo:${window.location.pathname}${window.location.search}`;

// Isolato in Suspense: così i prodotti restano nell'HTML della pagina anche senza conoscere i parametri.
function UrlFilters({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const params = useSearchParams();
  useEffect(() => onChange(new URLSearchParams(params)), [params, onChange]);
  return null;
}

export function ProductCatalogClient({ title, description, initialProducts: products, initialCategories = [], autoFocusSearch = false }: ProductCatalogClientProps) {
  const [filters, setFilters] = useState<CatalogFilters>(noFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [quickViewProduct, setQuickViewProduct] = useState<Product>();
  const syncProducts = useCartStore((state) => state.syncProducts);
  const written = useRef<string>('');
  const search = useRef<HTMLInputElement>(null);
  const listTop = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLParagraphElement>(null);

  useEffect(() => { syncProducts(products); }, [products, syncProducts]);
  // Tornando da una scheda si ritrova la lista lunga com'era: prima che il browser riporti lo scorrimento al suo posto.
  useLayoutEffect(() => { setShown(Number(sessionStorage.getItem(shownKey())) || PAGE); }, []);
  useEffect(() => { if (autoFocusSearch) search.current?.focus(); }, [autoFocusSearch]);

  const [readUrl] = useState(() => (params: URLSearchParams) => {
    const next = filtersFromParams(params);
    // L'indirizzo che abbiamo appena scritto noi non deve tornare indietro: cancellerebbe le ultime lettere digitate.
    if (paramsFromFilters(next) === written.current) return;
    written.current = paramsFromFilters(next);
    setFilters(next);
  });

  const update = (patch: Partial<CatalogFilters>) => {
    const next = { ...filters, ...patch };
    setFilters(next);
    setShown(PAGE);
    written.current = paramsFromFilters(next);
    window.history.replaceState(null, '', written.current ? `?${written.current}` : window.location.pathname);
    // Filtrando a metà lista la pagina si accorcia: senza tornare in cima ci si ritroverebbe davanti al fondo.
    if ((listTop.current?.getBoundingClientRect().top ?? 0) < 0) listTop.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const toggle = (key: ListFilter, value: string) => update({ [key]: filters[key].includes(value) ? filters[key].filter((entry) => entry !== value) : [...filters[key], value] });

  const visible = useMemo(() => filterProducts(products, filters), [products, filters]);
  const brands = useMemo(() => brandsByCount(products), [products]);
  const notes = useMemo(() => availableNotes(products), [products]);
  const active = [
    ...filters.notes.map((value) => ({ key: 'notes' as const, value, label: noteFamilies.find((family) => family.id === value)?.label ?? value })),
    ...filters.brands.map((value) => ({ key: 'brands' as const, value, label: value })),
    ...filters.prices.map((value) => ({ key: 'prices' as const, value, label: priceRanges.find((range) => range.id === value)?.label ?? value })),
    ...filters.intensities.map((value) => ({ key: 'intensities' as const, value, label: value }))
  ];
  const isFiltered = Boolean(filters.query || filters.categories.length || active.length);
  const showMore = () => {
    const next = shown + PAGE;
    setShown(next);
    sessionStorage.setItem(shownKey(), String(next));
  };
  const reset = () => update({ ...noFilters, sort: filters.sort });
  const countLabel = `${visible.length} ${visible.length === 1 ? 'prodotto' : 'prodotti'}`;

  const option = (key: ListFilter, value: string, label: string, count?: number) => (
    <label key={value} className="chip">
      <input type="checkbox" className="sr-only" checked={filters[key].includes(value)} onChange={() => toggle(key, value)} />{label}{count ? <span className="font-normal opacity-70">{count}</span> : null}
    </label>
  );

  return (
    <>
      <Suspense fallback={null}><UrlFilters onChange={readUrl} /></Suspense>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div><h1 className="font-serif text-5xl leading-none sm:text-7xl">{title}</h1>{description ? <p className="mt-4 max-w-xl text-lg leading-8 text-soft">{description}</p> : null}</div>
        <label className="relative block w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" size={18} aria-hidden="true" />
          <input ref={search} type="search" aria-label="Cerca nel catalogo" value={filters.query} onChange={(event) => update({ query: event.target.value })} placeholder="Profumo, marchio o nota" className="field w-full !rounded-full !pl-11 !text-base placeholder:text-soft" />
        </label>
      </div>

      <div className="mt-8 grid gap-2">
        {initialCategories.length ? <ChipRow label="Categorie">{initialCategories.map((category) => option('categories', category.slug, category.name))}</ChipRow> : null}
        {notes.length > 1 ? (
          <ChipRow label="Note">
            {notes.map(({ family }) => (
              <label key={family.id} className="chip !py-1 !pl-2">
                <input type="checkbox" className="sr-only" checked={filters.notes.includes(family.id)} onChange={() => toggle('notes', family.id)} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ingredientSrc(family.ingredient)} alt="" width={320} height={320} loading="lazy" className="h-8 w-8 object-contain" />{family.label}
              </label>
            ))}
          </ChipRow>
        ) : null}
      </div>

      <div ref={listTop} className="scroll-mt-16" />
      <div className="sticky top-16 z-20 -mx-3.5 mt-4 bg-night px-3.5 md:-mx-7 md:px-7">
        <div className="flex items-center gap-2 border-b border-line py-3">
          <p ref={count} tabIndex={-1} className="mr-auto text-sm text-soft outline-none" role="status">{countLabel}</p>
          <button type="button" className="chip" onClick={() => setSheetOpen(true)}><SlidersHorizontal size={16} aria-hidden="true" /> Filtri{active.length ? ` (${active.length})` : ''}</button>
          <select aria-label="Ordina i prodotti" value={filters.sort} onChange={(event) => update({ sort: event.target.value })} className="field !min-h-11 max-w-[46%] !rounded-full !border-line !bg-transparent !py-1.5 font-semibold">
            {sorts.map((sort) => <option key={sort.id} value={sort.id}>{sort.label}</option>)}
          </select>
        </div>
      </div>

      {isFiltered ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {active.map(({ key, value, label }) => <button key={key + value} type="button" className="chip" aria-label={`Togli il filtro ${label}`} onClick={() => { toggle(key, value); count.current?.focus({ preventScroll: true }); }}>{label} <X size={15} aria-hidden="true" /></button>)}
          <button type="button" className="btn btn-ghost !px-3 underline underline-offset-4" onClick={() => { reset(); count.current?.focus({ preventScroll: true }); }}>Azzera tutto</button>
        </div>
      ) : null}

      {visible.length ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
            {visible.slice(0, shown).map((product) => <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />)}
          </div>
          {visible.length > shown ? (
            <div className="mt-10 text-center">
              <p className="text-sm text-soft">Ne stai vedendo {shown} su {visible.length}</p>
              <button type="button" className="btn btn-outline mt-3" onClick={showMore}>Mostrane altri {Math.min(PAGE, visible.length - shown)}</button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="py-20 text-center">
          <p className="font-serif text-4xl">Nessun profumo trovato</p>
          <p className="mt-3 text-soft">{filters.notes.length > 1 ? 'Nessuno porta tutte queste note insieme: togline una.' : 'Togli un filtro oppure cerca una nota, per esempio vaniglia o oud.'}</p>
        </div>
      )}

      <SideSheet open={sheetOpen} title="Filtri" onClose={() => setSheetOpen(false)} footer={
        <div className="flex gap-3"><button type="button" className="btn btn-outline" onClick={reset} disabled={!isFiltered}>Azzera</button><button type="button" className="btn btn-primary flex-1" onClick={() => setSheetOpen(false)}>Mostra {countLabel}</button></div>
      }>
        <div className="grid gap-7">
          <FilterGroup title="Prezzo">{priceRanges.map((range) => option('prices', range.id, range.label))}</FilterGroup>
          <FilterGroup title="Intensità">{intensities.map((value) => option('intensities', value, value))}</FilterGroup>
          <FilterGroup title="Marchio">{brands.map((brand) => option('brands', brand.name, brand.name, brand.count))}</FilterGroup>
        </div>
      </SideSheet>
      <ProductQuickViewDialog product={quickViewProduct} onClose={() => setQuickViewProduct(undefined)} />
    </>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div role="group" aria-label={label} className="scroll-fade -mx-3.5 flex gap-2 overflow-x-auto px-3.5 py-1 [scrollbar-width:none] md:-mx-7 md:px-7 lg:mx-0 lg:flex-wrap lg:px-0 [&>*]:shrink-0">{children}</div>;
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset><legend className="font-serif text-2xl">{title}</legend><div className="mt-3 flex flex-wrap gap-2">{children}</div></fieldset>;
}
