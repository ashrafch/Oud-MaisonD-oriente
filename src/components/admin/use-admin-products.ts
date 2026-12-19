'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Product } from '@/types/catalog';

/** Sotto questa quantità un prodotto è segnalato nel riepilogo e nel magazzino. */
export const LOW_STOCK = 5;

export function useAdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin/products', { cache: 'no-store' });
      const payload = await response.json() as { products?: Product[]; error?: string };
      if (!response.ok || !payload.products) throw new Error(payload.error);
      setProducts(payload.products);
      setError(undefined);
    } catch (cause) {
      setError(cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  return { products, setProducts, isLoading, error, reload };
}
