'use client';

import { useEffect } from 'react';
import { ProductCard } from '@/components/product/product-card';
import { mergeProducts, useCartStore } from '@/lib/cart/store';
import { useMounted } from '@/lib/cart/use-mounted';
import { Button } from '@/components/ui/button';
import { EmptyShelf } from './empty-shelf';
import type { Product } from '@/types/catalog';

export function WishlistClient({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const wishlist = useCartStore((state) => state.wishlist);
  const catalogProducts = useCartStore((state) => state.catalogProducts);
  const syncProducts = useCartStore((state) => state.syncProducts);
  const mounted = useMounted();

  useEffect(() => {
    if (initialProducts.length) syncProducts(initialProducts);
  }, [initialProducts, syncProducts]);

  const catalog = mergeProducts(catalogProducts, initialProducts);
  const products = wishlist
    .map((id) => catalog.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  if (mounted && !products.length) {
    return (
      <div className="night">
        <section className="container grid min-h-[46vh] content-center justify-items-center py-16 text-center">
          <h1 className="font-serif text-5xl leading-none sm:text-7xl">Ancora nessun preferito</h1>
          <p className="mt-5 max-w-md leading-7 text-soft">Tocca il cuore su un profumo e lo ritrovi in questa pagina, anche la prossima volta.</p>
          <Button href="/products" variant="gold" className="mt-8">Scopri i profumi</Button>
        </section>
        <EmptyShelf products={initialProducts} />
      </div>
    );
  }

  return (
    <div className="night">
      <section className="container min-h-[70vh] pb-16 pt-8 sm:pt-14 lg:pb-24" aria-busy={!mounted}>
        <h1 className="font-serif text-5xl leading-none sm:text-7xl">I tuoi preferiti</h1>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
          {mounted ? products.map((product) => <ProductCard key={product.id} product={product} />) : null}
        </div>
      </section>
    </div>
  );
}
