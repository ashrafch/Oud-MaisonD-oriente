'use client';

import { Heart, ShoppingBag, Zap } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { Product } from '@/types/catalog';
import { useCartStore } from '@/lib/cart/store';

export function ProductActions({ product }: { product: Product }) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useCartStore((state) => state.toggleWishlist);
  const wishlist = useCartStore((state) => state.wishlist);
  const isWishlisted = wishlist.includes(product.id);

  const buyNow = () => {
    addItem(product.id, product);
    router.push('/checkout');
  };

  return (
    <div className="mt-7 flex flex-wrap gap-3">
      <button className="btn btn-primary w-full sm:w-auto" onClick={() => addItem(product.id, product)}>
        <ShoppingBag size={18} /> Aggiungi al carrello
      </button>
      <button className="btn btn-outline w-full sm:w-auto" onClick={buyNow}>
        <Zap size={18} /> Acquista ora
      </button>
      <button aria-pressed={isWishlisted} className="btn btn-ghost w-full sm:w-auto" onClick={() => toggleWishlist(product.id)}>
        <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} /> {isWishlisted ? 'Salvato nei preferiti' : 'Salva nei preferiti'}
      </button>
    </div>
  );
}
