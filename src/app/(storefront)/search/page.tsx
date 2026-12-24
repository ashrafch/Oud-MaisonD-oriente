import type { Metadata } from 'next';
import { ProductCatalogClient } from '@/components/storefront/product-catalog-client';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Cerca un profumo', robots: { index: false } };

export default async function SearchPage() {
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);
  return (
    <div className="night">
    <section className="container min-h-[70vh] pb-16 pt-8 sm:pt-14 lg:pb-24">
      <ProductCatalogClient title="Cosa cerchi?" initialProducts={products} initialCategories={categories} autoFocusSearch />
    </section>
    </div>
  );
}
