import type { Metadata } from 'next';
import { ProductCatalogClient } from '@/components/storefront/product-catalog-client';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Cerca un profumo', robots: { index: false } };

export default async function SearchPage() {
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);
  return (
    <section className="container py-10 sm:py-14">
      <ProductCatalogClient title="Cosa cerchi?" initialProducts={products} initialCategories={categories} autoFocusSearch />
    </section>
  );
}
