'use client';

import { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Plus, Search, ShoppingBag, X } from 'lucide-react';
import { SideSheet } from '@/components/ui/side-sheet';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { matchesSearch } from '@/lib/catalog/filters';
import { ingredientSrc, scentNotes, uniqueIngredients } from '@/lib/scent/ingredients';
import type { Product } from '@/types/catalog';

const PLACES = ['Il primo', 'Il secondo', 'Il terzo'];
const MINIMUM = 2;
// Le sagome dei posti vuoti: tre flaconi della hero, in ombra.
const SHADES = ['lattafa-khamrah', 'barakkat-rouge-540', 'lattafa-eclaire'];
const families = [
  { slug: '', label: 'Tutti' },
  { slug: 'donna', label: 'Donna' },
  { slug: 'uomo', label: 'Uomo' },
  { slug: 'oud', label: 'Oud' },
  { slug: 'gourmand', label: 'Dolci' }
];
const ingredientsOf = (product: Product) => uniqueIngredients(scentNotes(product.notes));

export function BundleBuilder({ products }: { products: Product[] }) {
  const addItem = useCartStore((state) => state.addItem);
  const [chosen, setChosen] = useState<(Product | null)[]>(PLACES.map(() => null));
  const [openPlace, setOpenPlace] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const places = useRef<HTMLOListElement>(null);
  const [family, setFamily] = useState('');
  const [query, setQuery] = useState('');

  const picked = chosen.filter((product): product is Product => Boolean(product));
  const total = picked.reduce((sum, product) => sum + product.price, 0);
  const missing = MINIMUM - picked.length;

  const choices = useMemo(() => {
    const taken = new Set(chosen.map((product) => product?.id));
    const known = new Set(chosen.flatMap((product) => (product ? ingredientsOf(product) : [])));
    return products
      .filter((product) => product.stock > 0 && !taken.has(product.id) && !product.categories.includes('casa') && !product.categories.includes('set-regalo')
        && (!family || product.categories.includes(family)) && matchesSearch(product, query))
      .map((product) => ({ product, shared: ingredientsOf(product).filter((id) => known.has(id)) }))
      .sort((a, b) => b.shared.length - a.shared.length || Number(b.product.tags.includes('bestseller')) - Number(a.product.tags.includes('bestseller')));
  }, [products, chosen, family, query]);

  const open = (index: number) => { setOpenPlace(index); setIsOpen(true); };
  const place = (index: number, product: Product | null) => {
    setChosen((current) => current.map((entry, position) => (position === index ? product : entry)));
    // Il pulsante premuto non c'è più: la tastiera riparte dal posto appena cambiato.
    window.setTimeout(() => places.current?.children[index]?.querySelector('button')?.focus({ preventScroll: true }), 60);
  };
  const addAll = () => {
    picked.forEach((product) => addItem(product.id, product));
    setChosen(PLACES.map(() => null));
  };

  return (
    <section id="componi" className="night compose scroll-mt-16" aria-labelledby="componi-titolo">
      <div className="container grid gap-x-16 gap-y-8 py-16 lg:grid-cols-[.72fr_1.28fr] lg:py-24">
        <div className="lg:self-end">
          <h2 id="componi-titolo" className="font-serif text-4xl leading-[1.05] sm:text-6xl">Componi la tua <em className="text-accent">selezione</em></h2>
          <p className="mt-5 max-w-md leading-7 text-soft">Due o tre profumi da alternare, o un regalo scelto da te. Tocca uno spazio: dal secondo in poi ti mostriamo prima quelli che hanno note in comune.</p>
        </div>
        <div className="flex min-h-[46px] flex-wrap items-center gap-x-6 gap-y-4 max-lg:order-last lg:self-start" aria-live="polite">
          {missing > 0 ? <p className="text-accent">{picked.length ? 'Ancora uno e la selezione è pronta.' : 'Comincia dal primo: ne bastano due.'}</p> : <>
            <button type="button" className="btn btn-gold step-in" onClick={addAll}><ShoppingBag size={18} aria-hidden="true" /> Aggiungi al carrello</button>
            <p className="text-sm text-soft"><span className="text-xl font-bold tabular-nums text-fg">{formatPrice(total)}</span> per {picked.length} profumi</p>
          </>}
        </div>

        <ol ref={places} className="grid gap-3 sm:grid-cols-3 sm:gap-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {chosen.map((product, index) => (
            <li key={index} className="compose-place" data-filled={product ? '' : undefined}>
              {product ? (
                <>
                  <span className="compose-photo"><Image src={product.image} alt="" fill sizes="(min-width:640px) 260px, 110px" className="object-cover" /></span>
                  <button type="button" className="compose-open focus-ring" aria-label={`Cambia ${product.name}`} onClick={() => open(index)} />
                  <div className="compose-text">
                    <span className="flex gap-1" aria-hidden="true">{ingredientsOf(product).slice(0, 4).map((id) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={id} src={ingredientSrc(id)} alt="" width={320} height={320} className="h-8 w-8 object-contain" />
                    ))}</span>
                    <p className="mt-1 font-serif text-2xl leading-tight">{product.name}</p>
                    <p className="mt-1 text-sm text-cream/80">{formatPrice(product.price)}</p>
                  </div>
                  <button type="button" className="icon-btn !absolute right-2 top-2 z-[3] bg-[#230b08]/70" aria-label={`Togli ${product.name}`} onClick={() => place(index, null)}><X size={18} /></button>
                </>
              ) : (
                <button type="button" className="compose-empty focus-ring" onClick={() => open(index)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/scent/bottles/${SHADES[index]}/poster.webp`} alt="" loading="lazy" className="compose-shade" />
                  <span className="flex-1 sm:order-2 sm:flex-none"><span className="block font-serif text-2xl">{PLACES[index]}</span><span className="text-sm text-cream/75">{index < MINIMUM ? 'Scegli un profumo' : 'Se vuoi'}</span></span>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-accent/60 text-accent"><Plus size={20} aria-hidden="true" /></span>
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>

      <SideSheet open={isOpen} title={`${PLACES[openPlace]} profumo`} onClose={() => { setIsOpen(false); setQuery(''); }}>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/60" size={17} aria-hidden="true" />
          <input type="search" aria-label="Cerca un profumo" placeholder="Nome, marchio o nota" className="field w-full !pl-11" value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
        <div className="mt-3 flex flex-wrap gap-2">{families.map((entry) => <button key={entry.slug} type="button" className="chip !px-4" aria-pressed={family === entry.slug} onClick={() => setFamily(entry.slug)}>{entry.label}</button>)}</div>
        <ul className="mt-4 divide-y divide-ink/10">
          {choices.map(({ product, shared }) => (
            <li key={product.id}>
              <button type="button" className="group flex w-full items-center gap-4 py-3 text-left" onClick={() => { place(openPlace, product); setIsOpen(false); setQuery(''); }}>
                <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#230b08]"><Image src={product.image} alt="" fill sizes="64px" className="object-cover" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-serif text-2xl leading-tight transition-colors group-hover:text-oud">{product.name}</span>
                  <span className="mt-0.5 block text-sm text-ink/70">{product.brand}</span>
                  {shared.length ? <span className="mt-1 flex items-center gap-1 text-sm text-oud">{shared.slice(0, 3).map((id) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={id} src={ingredientSrc(id)} alt="" width={320} height={320} loading="lazy" className="h-6 w-6 object-contain" />
                  ))} {shared.length === 1 ? 'una nota' : `${shared.length} note`} in comune</span> : null}
                </span>
                <span className="font-semibold tabular-nums">{formatPrice(product.price)}</span>
              </button>
            </li>
          ))}
        </ul>
        {choices.length ? null : <p className="py-10 text-center text-ink/75">Nessun profumo trovato. Prova un altro nome o togli il filtro.</p>}
      </SideSheet>
    </section>
  );
}
