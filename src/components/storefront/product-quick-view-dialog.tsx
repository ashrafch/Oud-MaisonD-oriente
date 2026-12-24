'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { ProductActions } from '@/components/product/product-actions';
import { StockUrgencyBadge } from '@/components/storefront/stock-urgency-badge';
import { formatPrice } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';

export function ProductQuickViewDialog({ product, onClose }: { product?: Product; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (product && !dialog.current?.open) dialog.current?.showModal();
  }, [product]);

  if (!product) return null;
  return (
    <dialog ref={dialog} aria-labelledby="anteprima-titolo" className="quick-view day m-auto max-h-[92dvh] w-[calc(100%-28px)] max-w-4xl overflow-y-auto rounded-[24px] shadow-soft backdrop:bg-[#1d0806]/75 backdrop:backdrop-blur-sm" onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <button type="button" aria-label="Chiudi l’anteprima" className="icon-btn !absolute right-3 top-3 z-10 bg-cream/90" onClick={() => dialog.current?.close()}><X size={20} /></button>
      <div className="grid md:grid-cols-[.9fr_1fr]">
        <div className="relative min-h-72 bg-[#230b08] md:min-h-[520px]"><Image src={product.image} alt={product.name} fill sizes="(min-width:768px) 430px, 100vw" className="object-cover" /></div>
        <div className="p-6 sm:p-8">
          <StockUrgencyBadge product={product} />
          <p className="mt-4 text-sm text-oud">{product.brand}</p>
          <h2 id="anteprima-titolo" className="mt-1 font-serif text-4xl leading-tight">{product.name}</h2>
          <p className="mt-3 text-2xl font-semibold">{formatPrice(product.price)}</p>
          <p className="mt-4 leading-7 text-ink/80">{product.shortDescription}</p>
          <ProductActions product={product} compact onAdded={() => dialog.current?.close()} />
          <Link href={`/products/${product.slug}`} className="boutique-text-link mt-5">Note e dettagli <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </dialog>
  );
}
