import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight, Plus } from 'lucide-react';
import { ProductActions } from '@/components/product/product-actions';
import { ProductScent } from '@/components/product/product-scent';
import { ProductViewTracker } from '@/components/product/product-view-tracker';
import { JsonLd } from '@/components/storefront/json-ld';
import { RecentlyViewedProducts } from '@/components/storefront/recently-viewed';
import { RecommendedPairings } from '@/components/storefront/recommended-pairings';
import { ShippingPromise } from '@/components/storefront/shipping-promise';
import { StockUrgencyBadge } from '@/components/storefront/stock-urgency-badge';
import { boutique } from '@/data/boutique';
import { intensities, mainBrand } from '@/lib/catalog/filters';
import { formatPrice } from '@/lib/cart/store';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/seo/json-ld';
import { getSupabaseCategories, getSupabaseProductBySlug, getSupabaseProductSlugs, getSupabaseProducts } from '@/lib/supabase/catalog';

export async function generateStaticParams() {
  const slugs = await getSupabaseProductSlugs();
  return slugs.map((slug: string) => ({ slug }));
}

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getSupabaseProductBySlug(slug);
  if (!product) return {};
  return { title: product.name, description: product.shortDescription, alternates: { canonical: `/products/${slug}` }, openGraph: { images: [product.image] } };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, allProducts, categories] = await Promise.all([
    getSupabaseProductBySlug(slug),
    getSupabaseProducts(),
    getSupabaseCategories()
  ]);
  if (!product) notFound();
  const category = categories.find((entry) => entry.slug === product.category);
  const saving = product.compareAtPrice ? product.compareAtPrice - product.price : 0;
  const path = [{ name: 'Profumi', href: '/products' }, ...(category ? [{ name: category.name, href: `/categories/${category.slug}` }] : []), { name: product.name, href: `/products/${product.slug}` }];

  return (
    <>
      <JsonLd data={[productJsonLd(product), breadcrumbJsonLd(path)]} />
      <ProductViewTracker product={product} />
      <div className="night">
        <div className="container pb-16 pt-3 sm:pt-5 lg:pb-24">
          <nav aria-label="Percorso" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-soft">
            {path.map((entry, index) => index === path.length - 1
              ? <span key={entry.href} aria-current="page">{entry.name}</span>
              : <span key={entry.href} className="inline-flex items-center gap-1.5"><Link href={entry.href} className="inline-flex min-h-11 items-center hover:text-accent">{entry.name}</Link><ChevronRight size={14} aria-hidden="true" /></span>)}
          </nav>
          <ProductScent product={product}>
            <div className="flex flex-wrap items-center gap-3">
              <Link href={`/products?marchio=${encodeURIComponent(mainBrand(product.brand))}`} className="inline-flex min-h-11 items-center text-accent underline decoration-saffron/40 underline-offset-4">{product.brand}</Link>
              <StockUrgencyBadge product={product} />
            </div>
            <h1 className="mt-1 font-serif text-5xl leading-none sm:text-6xl lg:text-7xl">{product.name}</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-soft">{product.shortDescription}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="text-3xl font-semibold tabular-nums">{formatPrice(product.price)}</span>
              {product.compareAtPrice ? <span className="text-lg text-soft line-through">{formatPrice(product.compareAtPrice)}</span> : null}
              {saving > 0 ? <span className="rounded-full bg-oud px-3 py-1 text-sm font-semibold text-cream">Risparmi {formatPrice(saving)}</span> : null}
            </div>
            <ProductActions product={product} />
            <dl className="mt-9 grid grid-cols-3 gap-4">
              <div><dt className="text-sm text-soft">Intensità</dt><dd className="mt-1 font-semibold">{product.intensity}<IntensityMeter value={product.intensity} /></dd></div>
              <Info label="Durata" value={product.duration} />
              <Info label="Per chi" value={product.gender === 'unisex' ? 'Per tutti' : product.gender === 'donna' ? 'Donna' : 'Uomo'} />
            </dl>
            <div className="mt-9">
              <details className="answer">
                <summary>Spedizione e ritiro <Plus size={18} aria-hidden="true" /></summary>
                <div className="grid gap-2 pb-5 leading-7 text-soft"><p><ShippingPromise />. Prepariamo gli ordini in 1–3 giorni lavorativi dopo il pagamento.</p><p>Oppure ritiri gratis in boutique: {boutique.address}.</p><p><Link href="/shipping" className="underline underline-offset-4 hover:text-accent">Tutto sulla spedizione</Link></p></div>
              </details>
              <details className="answer">
                <summary>Se cambi idea <Plus size={18} aria-hidden="true" /></summary>
                <div className="grid gap-2 pb-5 leading-7 text-soft"><p>Hai 14 giorni dalla consegna per il recesso. Il profumo deve essere integro e sigillato.</p><p><Link href="/returns" className="underline underline-offset-4 hover:text-accent">Come funziona un reso</Link></p></div>
              </details>
            </div>
          </ProductScent>
        </div>
        <RecommendedPairings product={product} products={allProducts} />
      </div>
      <RecentlyViewedProducts except={product.id} />
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-sm text-soft">{label}</dt><dd className="mt-1 font-semibold">{value}</dd></div>;
}

function IntensityMeter({ value }: { value: string }) {
  const level = intensities.indexOf(value) + 1;
  if (!level) return null;
  return <span aria-hidden="true" className="mt-2 flex gap-1">{intensities.map((entry, index) => <span key={entry} className={`h-1 w-6 rounded-full ${index < level ? 'bg-accent' : 'bg-cream/20'}`} />)}</span>;
}
