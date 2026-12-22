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

type ProductCardProps = {
  product: Product;
  onQuickView?: (product: Product) => void;
  /** Sostituisce la descrizione, per esempio con le note in comune. */
  reason?: string;
};

export function ProductCard({ product, onQuickView, reason }: ProductCardProps) {
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useCartStore((state) => state.toggleWishlist);
  const isWishlisted = useCartStore((state) => state.wishlist.includes(product.id));
  const ingredients = uniqueIngredients(scentNotes(product.notes)).slice(0, 4);
  const soldOut = product.stock <= 0;

  return (
    <div className="scent-cell">
      <article className="scent-card" onPointerMove={followLight}>
        <div className="scent-card-photo">
          <Image src={product.image} alt={product.name} fill sizes="(min-width: 1024px) 300px, (min-width: 640px) 45vw, 50vw" unoptimized={product.image.startsWith('data:')} />
        </div>
        <button
          type="button"
          aria-label={`${isWishlisted ? 'Rimuovi' : 'Salva'} ${product.name} ${isWishlisted ? 'dai' : 'nei'} preferiti`}
          aria-pressed={isWishlisted}
          className="icon-btn !absolute right-2 top-2 z-[5] bg-[#230b08]/60 text-cream hover:bg-[#230b08]/90"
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
        <div className="scent-card-body">
          <p className="truncate text-sm text-[#e6bd72]">{soldOut ? 'Esaurito' : product.brand}</p>
          <h3 className="mt-0.5 font-serif text-[1.7rem] leading-[1.08]">
            <Link href={`/products/${product.slug}`} className="scent-card-name outline-none">{product.name}</Link>
          </h3>
          <p className="scent-card-text mt-2 line-clamp-2 text-sm leading-6 text-cream/80">{reason ?? product.shortDescription}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-3">
            <p className="font-semibold leading-tight">
              {formatPrice(product.price)}
              {product.compareAtPrice ? <span className="block text-sm font-normal text-cream/70 line-through">{formatPrice(product.compareAtPrice)}</span> : null}
            </p>
            <div className="scent-card-action flex gap-1">
              {onQuickView ? <button type="button" aria-label={`Anteprima di ${product.name}`} title="Anteprima" className="scent-card-preview icon-btn text-cream" onClick={() => onQuickView(product)}><Eye size={19} aria-hidden="true" /></button> : null}
              <button type="button" aria-label={`Aggiungi ${product.name} al carrello`} title="Aggiungi al carrello" disabled={soldOut} className="btn btn-gold !h-11 !min-h-0 !w-11 !p-0" onClick={() => addItem(product.id, product)}><ShoppingBag size={18} aria-hidden="true" /></button>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
