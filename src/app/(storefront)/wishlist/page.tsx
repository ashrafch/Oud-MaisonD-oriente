import type { Metadata } from 'next';
import { WishlistClient } from '@/components/storefront/wishlist-client';
import { getSupabaseProducts } from '@/lib/supabase/catalog';

export const metadata: Metadata = { title: 'I tuoi preferiti', robots: { index: false } };

export default async function Page() {
  const products = await getSupabaseProducts();
  return <WishlistClient initialProducts={products} />;
}
