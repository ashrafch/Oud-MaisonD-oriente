'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Minus, Plus, ShoppingBag } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';

export function ProductActions({ product, compact = false, onAdded }: { product: Product; compact?: boolean; onAdded?: () => void }) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const closeCartDrawer = useCartStore((state) => state.closeCartDrawer);
  const toggleWishlist = useCartStore((state) => state.toggleWishlist);
  const isWishlisted = useCartStore((state) => state.wishlist.includes(product.id));
  const setCartQuantity = useCartStore((state) => state.setQuantity);
  const isInCart = useCartStore((state) => state.items.some((item) => item.productId === product.id));
  const [quantity, setQuantity] = useState(1);
  const [passed, setPassed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const soldOut = product.stock <= 0;

  useEffect(() => {
    if (compact || !root.current) return;
    // Il margine allunga lo schermo verso il basso: i pulsanti risultano fuori solo quando li si è superati, anche con uno scorrimento a scatto.
    const observer = new IntersectionObserver(([entry]) => setPassed(!entry.isIntersecting), { rootMargin: '0px 0px 100000px 0px' });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [compact]);

  const buyNow = () => {
    // Vale la quantità scelta qui, non quella di un'aggiunta precedente.
    if (isInCart) setCartQuantity(product.id, quantity);
    else addItem(product.id, product, quantity);
    closeCartDrawer();
    router.push('/checkout');
  };

  return (
    <div ref={root} className="mt-7">
      {soldOut ? <p className="mb-4 font-semibold">Al momento è esaurito. Salvalo nei preferiti per ritrovarlo.</p> : (
        <div className="flex gap-3">
          <div className="flex items-center rounded-full border border-line" role="group" aria-label="Quantità">
            <button type="button" className="icon-btn" aria-label="Diminuisci" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={16} /></button>
            <span className="min-w-6 text-center font-semibold tabular-nums" aria-live="polite">{quantity}</span>
            <button type="button" className="icon-btn" aria-label="Aumenta" disabled={quantity >= Math.min(99, product.stock)} onClick={() => setQuantity(quantity + 1)}><Plus size={16} /></button>
          </div>
          <button type="button" className={`btn flex-1 whitespace-nowrap !px-4 ${compact ? 'btn-primary' : 'btn-gold'}`} onClick={() => { addItem(product.id, product, quantity); onAdded?.(); }}><ShoppingBag size={18} aria-hidden="true" /> Aggiungi al carrello</button>
        </div>
      )}
      <div className="mt-3 flex gap-3">
        {soldOut || compact ? null : <button type="button" className="btn btn-outline flex-1" onClick={buyNow}>Acquista ora</button>}
        <button type="button" aria-label={isWishlisted ? 'Togli dai preferiti' : 'Salva nei preferiti'} aria-pressed={isWishlisted} className={`btn btn-outline whitespace-nowrap ${compact || soldOut ? 'flex-1' : ''}`} onClick={() => toggleWishlist(product.id)}>
          <Heart size={18} aria-hidden="true" fill={isWishlisted ? 'currentColor' : 'none'} /> {isWishlisted ? 'Salvato' : 'Salva'}
        </button>
      </div>
      {compact || soldOut ? null : (
        <div className="buy-bar" inert={!passed}>
          <p className="min-w-0 flex-1"><span className="block truncate font-serif text-xl leading-tight">{product.name}</span><span className="text-sm font-semibold">{formatPrice(product.price)}</span></p>
          <button type="button" className="btn btn-gold whitespace-nowrap" onClick={() => addItem(product.id, product, quantity)}><ShoppingBag size={18} aria-hidden="true" /> Aggiungi</button>
        </div>
      )}
    </div>
  );
}
