'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart, Minus, Plus, ShoppingBag, Store, Truck } from 'lucide-react';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { useShippingConfig } from '@/lib/cart/use-shipping-config';
import type { Product } from '@/types/catalog';

export function ProductActions({ product, compact = false }: { product: Product; compact?: boolean }) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const closeCartDrawer = useCartStore((state) => state.closeCartDrawer);
  const toggleWishlist = useCartStore((state) => state.toggleWishlist);
  const isWishlisted = useCartStore((state) => state.wishlist.includes(product.id));
  const isInCart = useCartStore((state) => state.items.some((item) => item.productId === product.id));
  const { baseCost, freeThreshold } = useShippingConfig();
  const [quantity, setQuantity] = useState(1);
  const soldOut = product.stock <= 0;

  const buyNow = () => {
    if (!isInCart) addItem(product.id, product, quantity);
    closeCartDrawer();
    router.push('/checkout');
  };

  return (
    <div className="mt-7">
      {soldOut ? <p className="mb-4 font-semibold">Al momento è esaurito. Salvalo nei preferiti per ritrovarlo.</p> : (
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center rounded-full border border-ink/20" role="group" aria-label="Quantità">
            <button type="button" className="icon-btn" aria-label="Diminuisci" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus size={16} /></button>
            <span className="min-w-7 text-center font-semibold tabular-nums" aria-live="polite">{quantity}</span>
            <button type="button" className="icon-btn" aria-label="Aumenta" disabled={quantity >= Math.min(99, product.stock)} onClick={() => setQuantity(quantity + 1)}><Plus size={16} /></button>
          </div>
          <button type="button" className="btn btn-primary flex-1 whitespace-nowrap" onClick={() => addItem(product.id, product, quantity)}><ShoppingBag size={18} aria-hidden="true" /> Aggiungi al carrello</button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        {soldOut || compact ? null : <button type="button" className="btn btn-outline flex-1" onClick={buyNow}>Acquista ora</button>}
        <button type="button" aria-pressed={isWishlisted} className="btn btn-ghost flex-1" onClick={() => toggleWishlist(product.id)}>
          <Heart size={18} aria-hidden="true" fill={isWishlisted ? 'currentColor' : 'none'} /> {isWishlisted ? 'Nei preferiti' : 'Salva nei preferiti'}
        </button>
      </div>
      {compact ? null : (
        <ul className="mt-5 grid gap-2 border-t border-ink/10 pt-5 text-sm text-ink/80">
          <li className="flex items-center gap-3"><Truck size={18} className="shrink-0 text-oud" aria-hidden="true" /> Spedizione {formatPrice(baseCost)}{freeThreshold > 0 ? `, gratuita da ${formatPrice(freeThreshold)}` : ''}</li>
          <li className="flex items-center gap-3"><Store size={18} className="shrink-0 text-oud" aria-hidden="true" /> Ritiro gratuito in boutique a Bologna</li>
        </ul>
      )}
    </div>
  );
}
