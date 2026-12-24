import { ProductCard } from '@/components/product/product-card';
import { featuredProducts } from '@/lib/catalog/filters';
import type { Product } from '@/types/catalog';

/** Sotto a una pagina vuota: qualche profumo da cui ripartire. */
export function EmptyShelf({ products }: { products: Product[] }) {
  const featured = featuredProducts(products, 4);
  if (!featured.length) return null;
  return (
    <section className="container pb-16 lg:pb-24" aria-labelledby="ripartenza-titolo">
      <h2 id="ripartenza-titolo" className="font-serif text-3xl sm:text-5xl">La selezione OUDÉ</h2>
      <div className="rail mt-6">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
    </section>
  );
}
