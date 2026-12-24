'use client';

import { ProductCard } from '@/components/product/product-card';
import type { Product } from '@/types/catalog';
import { useCartStore } from '@/lib/cart/store';

export function RecentlyViewedProducts({ except }: { except?: string }) {
  const recentlyViewed = useCartStore((state) => state.recentlyViewed);
  const catalogProducts = useCartStore((state) => state.catalogProducts);
  const products = recentlyViewed
    .filter((id) => id !== except)
    .map((id) => catalogProducts.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));
  if (!products.length) return null;

  return (
    <section className="night" aria-labelledby="visti-titolo">
      <div className="container py-16 lg:py-24">
        <h2 id="visti-titolo" className="font-serif text-3xl sm:text-5xl">Visti di recente</h2>
        <div className="rail mt-6">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </div>
    </section>
  );
}
