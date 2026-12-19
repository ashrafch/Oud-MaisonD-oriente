import type { MetadataRoute } from 'next';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);
  return [
    '', '/products', '/about', '/contact', '/faq', '/shipping', '/returns',
    ...categories.map((category) => `/categories/${category.slug}`),
    ...products.map((product) => `/products/${product.slug}`)
  ].map((path) => ({ url: `${base}${path}` }));
}
