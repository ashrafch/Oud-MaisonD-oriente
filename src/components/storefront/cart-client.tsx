'use client';

import { ProductCard } from '@/components/product/product-card';
import { Button } from '@/components/ui/button';
import type { Product } from '@/types/catalog';
import { CartLine, CouponField, FreeShippingBar, TotalsList, useCart } from './cart-summary';

export function CartClient({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const { lines, products, totals, shipping } = useCart(initialProducts);

  if (!lines.length) {
    return (
      <section className="container grid min-h-[50vh] content-center justify-items-center py-12 text-center">
        <h1 className="font-serif text-4xl sm:text-6xl">Il carrello è vuoto</h1>
        <p className="mt-4 text-ink/75">Scegli i tuoi profumi dal catalogo: li ritroverai qui.</p>
        <Button href="/products" className="mt-6">Scopri i profumi</Button>
      </section>
    );
  }

  const inCart = new Set(lines.map(({ product }) => product.id));
  const families = new Set(lines.flatMap(({ product }) => product.categories));
  const affinity = (product: Product) => product.categories.filter((slug) => families.has(slug)).length + (product.tags.includes('bestseller') ? 1 : 0);
  const suggestions = products.filter((product) => product.stock > 0 && !inCart.has(product.id)).sort((a, b) => affinity(b) - affinity(a)).slice(0, 4);

  return (
    <section className="container py-10 sm:py-14">
      <h1 className="font-serif text-4xl sm:text-6xl">Il tuo carrello</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px] lg:gap-12">
        <ul className="self-start divide-y divide-ink/10 border-y border-ink/10">{lines.map(({ item, product }) => <CartLine key={product.id} item={item} product={product} />)}</ul>
        <aside aria-label="Riepilogo" className="surface grid h-fit gap-5 p-6 lg:sticky lg:top-24">
          <FreeShippingBar totals={totals} threshold={shipping.freeThreshold} />
          <TotalsList totals={totals} />
          <CouponField />
          <Button href="/checkout">Vai al pagamento</Button>
          <p className="text-center text-sm text-ink/70">Puoi anche ritirare in boutique: lo scegli al passo successivo.</p>
        </aside>
      </div>
      {suggestions.length ? (
        <div className="mt-16">
          <h2 className="font-serif text-3xl sm:text-4xl">Stanno bene con la tua scelta</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{suggestions.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </div>
      ) : null}
    </section>
  );
}
