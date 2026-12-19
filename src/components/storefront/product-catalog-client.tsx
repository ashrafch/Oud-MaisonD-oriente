'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '@/components/product/product-card';
import { ProductQuickViewDialog } from '@/components/storefront/product-quick-view-dialog';
import { SideSheet } from '@/components/ui/side-sheet';
import { useCartStore } from '@/lib/cart/store';
import { brandsByCount, filterProducts, filtersFromParams, intensities, noFilters, paramsFromFilters, priceRanges, sorts, type CatalogFilters } from '@/lib/catalog/filters';
import type { Category, Product } from '@/types/catalog';

type ListFilter = 'categories' | 'brands' | 'prices' | 'intensities';
type ProductCatalogClientProps = {
  title: string;
  description?: string;
  initialProducts: Product[];
  /** Le categorie tra cui filtrare; non serve nelle pagine che mostrano già una sola categoria. */
  initialCategories?: Category[];
  autoFocusSearch?: boolean;
};

// Isolato in Suspense: così i prodotti restano nell'HTML della pagina anche senza conoscere i parametri.
function UrlFilters({ onChange }: { onChange: (params: URLSearchParams) => void }) {
  const params = useSearchParams();
  useEffect(() => onChange(new URLSearchParams(params)), [params, onChange]);
  return null;
}

export function ProductCatalogClient({ title, description, initialProducts: products, initialCategories = [], autoFocusSearch = false }: ProductCatalogClientProps) {
  const [filters, setFilters] = useState<CatalogFilters>(noFilters);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product>();
  const syncProducts = useCartStore((state) => state.syncProducts);
  const written = useRef<string>('');
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => { syncProducts(products); }, [products, syncProducts]);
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
    written.current = paramsFromFilters(next);
    window.history.replaceState(null, '', written.current ? `?${written.current}` : window.location.pathname);
  };
  const toggle = (key: ListFilter, value: string) => update({ [key]: filters[key].includes(value) ? filters[key].filter((entry) => entry !== value) : [...filters[key], value] });

  const visible = useMemo(() => filterProducts(products, filters), [products, filters]);
  const brands = useMemo(() => brandsByCount(products), [products]);
  const active = [
    ...filters.brands.map((value) => ({ key: 'brands' as const, value, label: value })),
    ...filters.prices.map((value) => ({ key: 'prices' as const, value, label: priceRanges.find((range) => range.id === value)?.label ?? value })),
    ...filters.intensities.map((value) => ({ key: 'intensities' as const, value, label: value }))
  ];
  const isFiltered = Boolean(filters.query || filters.categories.length || active.length);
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
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div><h1 className="font-serif text-4xl sm:text-6xl">{title}</h1>{description ? <p className="mt-3 max-w-xl leading-7 text-ink/75">{description}</p> : null}</div>
        <label className="relative block w-full lg:max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={18} aria-hidden="true" />
          <input ref={search} type="search" aria-label="Cerca nel catalogo" value={filters.query} onChange={(event) => update({ query: event.target.value })} placeholder="Profumo, marchio o nota" className="field w-full !rounded-full !pl-11" />
        </label>
      </div>

      {initialCategories.length ? (
        <div className="-mx-3.5 mt-7 flex gap-2 overflow-x-auto px-3.5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {initialCategories.map((category) => <span key={category.slug} className="shrink-0">{option('categories', category.slug, category.name)}</span>)}
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-ink/10 pt-4">
        <p className="mr-auto basis-full text-sm text-ink/75 sm:basis-auto" role="status">{countLabel}</p>
        <button type="button" className="chip" onClick={() => setSheetOpen(true)}><SlidersHorizontal size={16} aria-hidden="true" /> Filtri{active.length ? ` (${active.length})` : ''}</button>
        <select aria-label="Ordina i prodotti" value={filters.sort} onChange={(event) => update({ sort: event.target.value })} className="field !min-h-11 !rounded-full !py-1.5 font-semibold">
          {sorts.map((sort) => <option key={sort.id} value={sort.id}>{sort.label}</option>)}
        </select>
      </div>

      {active.length || (isFiltered && !visible.length) ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {active.map(({ key, value, label }) => <button key={key + value} type="button" className="chip" aria-label={`Togli il filtro ${label}`} onClick={() => toggle(key, value)}>{label} <X size={15} aria-hidden="true" /></button>)}
          <button type="button" className="btn btn-ghost !px-3 underline underline-offset-4" onClick={reset}>Azzera tutto</button>
        </div>
      ) : null}

      {visible.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((product) => <ProductCard key={product.id} product={product} onQuickView={setQuickViewProduct} />)}
        </div>
      ) : (
        <div className="surface mt-6 p-10 text-center">
          <p className="font-serif text-3xl">Nessun profumo trovato</p>
          <p className="mt-2 text-ink/75">Togli un filtro oppure cerca una nota, per esempio vaniglia o oud.</p>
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

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset><legend className="font-serif text-2xl">{title}</legend><div className="mt-3 flex flex-wrap gap-2">{children}</div></fieldset>;
}
