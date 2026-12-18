import { notFound } from 'next/navigation';
import { ProductActions } from '@/components/product/product-actions';
import { ProductScent } from '@/components/product/product-scent';
import { ProductViewTracker } from '@/components/product/product-view-tracker';
import { RecommendedPairings } from '@/components/storefront/recommended-pairings';
import { StockUrgencyBadge } from '@/components/storefront/stock-urgency-badge';
import { formatPrice } from '@/lib/cart/store';
import { productJsonLd } from '@/lib/seo/json-ld';
import { getSupabaseProductBySlug, getSupabaseProductSlugs, getSupabaseProducts } from '@/lib/supabase/catalog';

export async function generateStaticParams() {
  const slugs = await getSupabaseProductSlugs();
  return slugs.map((slug: string) => ({ slug }));
}

type ProductPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getSupabaseProductBySlug(slug);
  if (!product) return {};
  return { title: product.name, description: product.shortDescription, openGraph: { images: [product.image] } };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [product, allProducts] = await Promise.all([
    getSupabaseProductBySlug(slug),
    getSupabaseProducts()
  ]);
  if (!product) notFound();
  return (
    <section className="container py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product)) }} />
      <ProductScent product={product}>
          <p className="text-sm font-semibold uppercase tracking-widest text-oud">{product.brand}</p>
          <ProductViewTracker product={product} />
          <div className="mt-3"><StockUrgencyBadge product={product} /></div>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl">{product.name}</h1>
          <p className="mt-4 text-base leading-7 text-ink/68 sm:text-lg sm:leading-8">{product.shortDescription}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-2xl font-semibold sm:text-3xl">{formatPrice(product.price)}</span>
            {product.compareAtPrice ? <span className="text-lg text-ink/40 line-through">{formatPrice(product.compareAtPrice)}</span> : null}
            <span className="rounded bg-sage/12 px-3 py-1 text-sm font-semibold text-sage">{product.stock > 0 ? 'Disponibile' : 'Esaurito'}</span>
          </div>
          <ProductActions product={product} />
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <Info label="Intensità" value={product.intensity} />
            <Info label="Durata" value={product.duration} />
            <Info label="Per chi" value={product.gender} />
          </div>
      </ProductScent>
      <RecommendedPairings product={product} products={allProducts} />
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="rounded bg-mist p-4"><p className="text-xs uppercase tracking-widest text-ink/45">{label}</p><p className="mt-1 font-semibold capitalize">{value}</p></div>;
}
