'use client';

import { useEffect } from 'react';
import { useCartStore } from '@/lib/cart/store';
import { CHECKOUT_DRAFT } from './checkout-client';

const LAST_ORDER = 'oude-ultimo-ordine';

/** La conferma svuota il carrello una volta sola: riaprirla dopo giorni non deve cancellare la spesa nuova. */
export function ClearCart({ order }: { order: string }) {
  const clearCart = useCartStore((state) => state.clearCart);
  useEffect(() => {
    if (localStorage.getItem(LAST_ORDER) === order) return;
    const clear = () => {
      clearCart();
      localStorage.setItem(LAST_ORDER, order);
      sessionStorage.removeItem(CHECKOUT_DRAFT);
    };
    // Zustand rilegge il carrello salvato durante l'avvio: svuotarlo prima non avrebbe effetto.
    if (useCartStore.persist.hasHydrated()) { clear(); return; }
    return useCartStore.persist.onFinishHydration(clear);
  }, [clearCart, order]);
  return null;
}
