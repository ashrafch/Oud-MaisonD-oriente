'use client';

import type { PointerEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '@/types/catalog';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { ingredientSrc, scentNotes, uniqueIngredients } from '@/lib/scent/ingredients';

// La luce della card segue il puntatore: solo due variabili CSS, nessun nuovo render.
function followLight(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  const box = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`);
  event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`);
}

export function ProductCard({ product, onQuickView }: { product: Product; onQuickView?: (product: Product) => void }) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useCartStore((state) => state.toggleWishlist);
  const wishlist = useCartStore((state) => state.wishlist);
  const isWishlisted = wishlist.includes(product.id);
  const ingredients = uniqueIngredients(scentNotes(product.notes)).slice(0, 4);
  const soldOut = product.stock <= 0;

  return (
    <article className="scent-card" onPointerMove={followLight}>
      <div className="scent-card-photo">
        <Image src={product.image} alt={product.name} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 45vw, 92vw" unoptimized={product.image.startsWith('data:')} />
      </div>
      <button
        type="button"
        aria-label={`${isWishlisted ? 'Rimuovi' : 'Salva'} ${product.name} ${isWishlisted ? 'dai' : 'nei'} preferiti`}
        aria-pressed={isWishlisted}
        className="icon-btn !absolute right-3 top-3 z-[5] bg-[#230b08]/60 text-cream hover:bg-[#230b08]/90"
        onClick={() => toggleWishlist(product.id)}
      >
        <Heart size={18} aria-hidden="true" fill={isWishlisted ? 'currentColor' : 'none'} />
      </button>
      <div aria-hidden="true" className="scent-card-notes">
        {ingredients.map(id => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={id} src={ingredientSrc(id)} alt="" width={320} height={320} loading="lazy" decoding="async" />
        ))}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-3">
        <p className="text-xs text-saffron">{product.brand} · {soldOut ? 'Esaurito' : product.intensity}</p>
        <h3 className="mt-1 font-serif text-2xl leading-tight">
          <Link href={`/products/${product.slug}`} className="scent-card-name outline-none">{product.name}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-cream/70">{product.shortDescription}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <p className="text-lg font-semibold">
            {formatPrice(product.price)}
            {product.compareAtPrice ? <span className="ml-2 text-sm font-normal text-cream/55 line-through">{formatPrice(product.compareAtPrice)}</span> : null}
          </p>
          <div className="scent-card-action flex gap-1">
            {onQuickView ? <button type="button" aria-label={`Anteprima di ${product.name}`} title="Anteprima" className="icon-btn text-cream" onClick={() => onQuickView(product)}><Eye size={19} aria-hidden="true" /></button> : null}
            <button type="button" aria-label={`Aggiungi ${product.name} al carrello`} title="Aggiungi al carrello" disabled={soldOut} className="btn btn-gold !h-11 !min-h-0 !w-11 !p-0" onClick={() => addItem(product.id, product)}><ShoppingBag size={18} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </article>
  );
}
