import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ProductCatalogClient } from '@/components/storefront/product-catalog-client';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

export const revalidate = 60;

export async function generateStaticParams() {
  const categories = await getSupabaseCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

type CategoryPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = (await getSupabaseCategories()).find((item) => item.slug === slug);
  return category ? { title: category.name, description: category.description, alternates: { canonical: `/categories/${slug}` } } : {};
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [categories, products] = await Promise.all([
    getSupabaseCategories(),
    getSupabaseProducts()
  ]);
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const items = products.filter((product) => product.categories.includes(category.slug));
  return (
    <div className="night">
    <section className="container min-h-[70vh] pb-16 pt-8 sm:pt-14 lg:pb-24">
      {items.length ? <ProductCatalogClient key={slug} title={category.name} description={category.description} initialProducts={items} /> : (
        <>
          <h1 className="font-serif text-5xl sm:text-7xl">{category.name}</h1>
          <p className="mt-4 text-soft">Al momento non ci sono prodotti in questa categoria.</p>
          <Link href="/products" className="boutique-text-link mt-3">Scopri tutti i profumi</Link>
        </>
      )}
    </section>
    </div>
  );
}
