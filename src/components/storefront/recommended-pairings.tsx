import { ProductCard } from '@/components/product/product-card';
import { similarProducts } from '@/lib/scent/match';
import type { Product } from '@/types/catalog';

export function RecommendedPairings({ product, products }: { product: Product; products: Product[] }) {
  const similar = similarProducts(product, products);
  if (!similar.length) return null;

  return (
    <section className="border-t border-line" aria-labelledby="simili-titolo">
      <div className="container py-14 lg:py-20">
        <h2 id="simili-titolo" className="font-serif text-3xl leading-tight sm:text-5xl">Se ti piace {product.name}</h2>
        <div className="rail mt-6">
          {similar.map(({ product: item, shared }) => <ProductCard key={item.id} product={item} reason={shared.length ? `In comune: ${shared.slice(0, 3).join(', ').toLowerCase()}` : undefined} />)}
        </div>
      </div>
    </section>
  );
}
