'use client';

import { useEffect } from 'react';
import { useCartStore } from '@/lib/cart/store';

/** Dopo il pagamento su Stripe si torna qui da un altro sito: il carrello salvato va svuotato. */
export function ClearCart() {
  const clearCart = useCartStore((state) => state.clearCart);
  useEffect(() => {
    // Zustand rilegge il carrello salvato durante l'avvio: svuotarlo prima non avrebbe effetto.
    if (useCartStore.persist.hasHydrated()) clearCart();
    return useCartStore.persist.onFinishHydration(clearCart);
  }, [clearCart]);
  return null;
}
