import type { Metadata } from 'next';
import { ProductCatalogClient } from '@/components/storefront/product-catalog-client';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Tutti i profumi', description: 'Il catalogo di profumi arabi OUDÉ: cerca per marchio, nota, intensità o prezzo.', alternates: { canonical: '/products' } };

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);
  return (
    <div className="night">
    <section className="container min-h-[70vh] pb-16 pt-8 sm:pt-14 lg:pb-24">
      <ProductCatalogClient title="Tutti i profumi" initialProducts={products} initialCategories={categories} />
    </section>
    </div>
  );
}
