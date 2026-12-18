'use client';

import Link from 'next/link';
import { Heart, Search, ShoppingBag, UserRound } from 'lucide-react';
import { useCartStore } from '@/lib/cart/store';

export function HeaderActions({ onStage = false }: { onStage?: boolean }) {
  const itemCount = useCartStore((state) => state.items.reduce((sum, item) => sum + item.quantity, 0));
  const wishlistCount = useCartStore((state) => state.wishlist.length);
  const openCartDrawer = useCartStore((state) => state.openCartDrawer);

  return (
    <div className={`flex shrink-0 items-center sm:gap-1 ${onStage ? 'text-cream' : 'text-ink/80'}`}>
      <Link aria-label="Cerca" className="icon-btn" href="/search">
        <Search size={19} />
      </Link>
      <Link aria-label="Preferiti" className="icon-btn relative" href="/wishlist">
        <Heart size={19} />
        {wishlistCount ? <span className="absolute right-0 top-0 min-w-5 rounded-full bg-saffron px-1 text-center text-[11px] font-semibold text-ink">{wishlistCount}</span> : null}
      </Link>
      <button aria-label="Carrello" className="icon-btn relative" onClick={openCartDrawer}>
        <ShoppingBag size={19} />
        {itemCount ? <span className="absolute right-0 top-0 min-w-5 rounded-full bg-oud px-1 text-center text-[11px] font-semibold text-white">{itemCount}</span> : null}
      </button>
      <Link aria-label="Admin" className="icon-btn" href="/admin">
        <UserRound size={19} />
      </Link>
    </div>
  );
}
