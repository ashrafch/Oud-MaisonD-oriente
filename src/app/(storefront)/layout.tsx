import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { CartDrawer } from '@/components/storefront/cart-drawer';
import { CookieBanner } from '@/components/storefront/cookie-banner';
import { Toast } from '@/components/storefront/toast';
import { WhatsAppButton } from '@/components/storefront/whatsapp-button';
import { brandsByCount } from '@/lib/catalog/filters';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

// Prezzi, scorte e visibilità cambiati dal pannello arrivano su tutte le pagine del negozio entro un minuto.
export const revalidate = 60;

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);

  return (
    <>
      <Header brands={brandsByCount(products)} categories={categories} />
      <main>{children}</main>
      <Footer categories={categories} />
      <CartDrawer initialProducts={products} />
      <Toast />
      <CookieBanner />
      <WhatsAppButton />
    </>
  );
}
