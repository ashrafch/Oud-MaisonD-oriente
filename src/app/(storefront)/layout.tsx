import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { CartDrawer } from '@/components/storefront/cart-drawer';
import { CookieBanner } from '@/components/storefront/cookie-banner';
import { JsonLd } from '@/components/storefront/json-ld';
import { Toast } from '@/components/storefront/toast';
import { WhatsAppButton } from '@/components/storefront/whatsapp-button';
import { brandsByCount } from '@/lib/catalog/filters';
import { storeJsonLd } from '@/lib/seo/json-ld';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';

// Prezzi, scorte e visibilità cambiati dal pannello arrivano su tutte le pagine del negozio entro un minuto.
export const revalidate = 60;

export default async function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const [products, categories] = await Promise.all([getSupabaseProducts(), getSupabaseCategories()]);

  return (
    <>
      <JsonLd data={storeJsonLd()} />
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-full focus:bg-cream focus:px-5 focus:py-3 focus:font-semibold focus:text-ink">Vai al contenuto</a>
      <Header brands={brandsByCount(products)} categories={categories} />
      <main id="contenuto">{children}</main>
      <Footer categories={categories} />
      <CartDrawer initialProducts={products} />
      <Toast />
      <CookieBanner />
      <WhatsAppButton />
    </>
  );
}
