'use client';

import { useEffect } from 'react';
import { ProductCard } from '@/components/product/product-card';
import { mergeProducts, useCartStore } from '@/lib/cart/store';
import { Button } from '@/components/ui/button';
import type { Product } from '@/types/catalog';

export function WishlistClient({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const wishlist = useCartStore((state) => state.wishlist);
  const catalogProducts = useCartStore((state) => state.catalogProducts);
  const syncProducts = useCartStore((state) => state.syncProducts);

  useEffect(() => {
    if (initialProducts.length) syncProducts(initialProducts);
  }, [initialProducts, syncProducts]);

  const catalog = mergeProducts(catalogProducts, initialProducts);
  const products = wishlist
    .map((id) => catalog.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  return (
    <div className="night">
      <section className="container min-h-[70vh] pb-20 pt-6 sm:pt-10">
        <h1 className="font-serif text-5xl leading-none sm:text-7xl">I tuoi preferiti</h1>
        {products.length ? (
          <div className="mt-9 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <div className="mt-6 max-w-md">
            <p className="text-lg leading-8 text-soft">Qui non c’è ancora nulla. Tocca il cuore su un profumo e lo ritrovi in questa pagina, anche la prossima volta.</p>
            <Button href="/products" variant="gold" className="mt-7">Scopri i profumi</Button>
          </div>
        )}
      </section>
    </div>
  );
}
