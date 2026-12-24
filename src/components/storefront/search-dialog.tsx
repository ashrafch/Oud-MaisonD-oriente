'use client';

import { useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, X } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { filterProducts, noFilters } from '@/lib/catalog/filters';
import { availableNotes } from '@/lib/scent/families';
import { ingredientSrc } from '@/lib/scent/ingredients';

const SHOWN = 6;

/** Ricerca immediata sui profumi già in memoria: i risultati cambiano a ogni lettera, senza richieste al server. */
export function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const products = useCartStore((state) => state.catalogProducts);
  const [text, setText] = useState('');
  const query = useDeferredValue(text.trim());

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  const found = useMemo(() => (query ? filterProducts(products, { ...noFilters, query }) : []), [products, query]);
  const notes = useMemo(() => availableNotes(products).slice(0, 10), [products]);
  const allHref = `/products?q=${encodeURIComponent(query)}`;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    router.push(`/products?q=${encodeURIComponent(text.trim())}`);
    onClose();
  };

  return (
    <dialog ref={dialog} aria-label="Cerca un profumo" className="search-panel night" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="container py-6 sm:py-10">
        <form role="search" className="flex items-end gap-3" onSubmit={submit}>
          <input autoFocus type="search" enterKeyHint="search" aria-label="Profumo, marchio o nota" placeholder="Cosa cerchi?" autoComplete="off" className="search-input" value={text} onChange={(event) => setText(event.target.value)} />
          <button type="button" aria-label="Chiudi la ricerca" className="icon-btn mb-2" onClick={() => dialog.current?.close()}><X size={22} /></button>
        </form>

        {query ? (
          <>
            <p role="status" className="mt-5 text-sm text-soft">{found.length ? `${found.length} ${found.length === 1 ? 'profumo trovato' : 'profumi trovati'}` : 'Nessun profumo con questo nome. Prova una nota, per esempio vaniglia.'}</p>
            <ul className="mt-3 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {found.slice(0, SHOWN).map((product) => (
                <li key={product.id} className="border-b border-line">
                  <Link href={`/products/${product.slug}`} onClick={onClose} className="focus-ring group flex items-center gap-4 py-3">
                    <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-2xl bg-panel"><Image src={product.image} alt="" fill sizes="64px" className="object-cover" /></span>
                    <span className="min-w-0"><span className="block font-serif text-2xl leading-tight transition-colors group-hover:text-accent">{product.name}</span><span className="mt-1 block text-sm text-soft">{product.brand} · {product.stock > 0 ? formatPrice(product.price) : 'Esaurito'}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
            {found.length > SHOWN ? <Link href={allHref} onClick={onClose} className="boutique-text-link mt-5">Vedi tutti i {found.length} <ArrowRight size={17} aria-hidden="true" /></Link> : null}
          </>
        ) : (
          <div className="mt-7">
            <p className="text-sm text-soft">Oppure parti da una nota</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {notes.map(({ family }) => (
                <Link key={family.id} href={`/products?nota=${family.id}`} onClick={onClose} className="chip !pl-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ingredientSrc(family.ingredient)} alt="" width={320} height={320} className="h-8 w-8 object-contain" />{family.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
