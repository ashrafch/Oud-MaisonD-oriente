import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ProductActions } from '@/components/product/product-actions';
import { ProductScent } from '@/components/product/product-scent';
import { ProductViewTracker } from '@/components/product/product-view-tracker';
import { RecommendedPairings } from '@/components/storefront/recommended-pairings';
import { StockUrgencyBadge } from '@/components/storefront/stock-urgency-badge';
import { mainBrand } from '@/lib/catalog/filters';
import { formatPrice } from '@/lib/cart/store';
import { productJsonLd } from '@/lib/seo/json-ld';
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
  return (
    <section className="container py-6 sm:py-8">
      <nav aria-label="Percorso" className="mb-5 flex flex-wrap items-center gap-1.5 text-sm text-ink/75">
        <Link href="/products" className="inline-flex min-h-9 items-center hover:text-oud">Profumi</Link>
        {category ? <><ChevronRight size={14} aria-hidden="true" /><Link href={`/categories/${category.slug}`} className="inline-flex min-h-9 items-center hover:text-oud">{category.name}</Link></> : null}
        <ChevronRight size={14} aria-hidden="true" /><span aria-current="page">{product.name}</span>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product)) }} />
      <ProductScent product={product}>
          <ProductViewTracker product={product} />
          <div className="flex flex-wrap items-center gap-3"><Link href={`/products?marchio=${encodeURIComponent(mainBrand(product.brand))}`} className="inline-flex min-h-9 items-center font-semibold text-oud underline decoration-oud/30 underline-offset-4">{product.brand}</Link><StockUrgencyBadge product={product} /></div>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl">{product.name}</h1>
          <p className="mt-4 text-base leading-7 text-ink/80 sm:text-lg sm:leading-8">{product.shortDescription}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="text-2xl font-semibold sm:text-3xl">{formatPrice(product.price)}</span>
            {product.compareAtPrice ? <span className="text-lg text-ink/65 line-through">{formatPrice(product.compareAtPrice)}</span> : null}
            {saving > 0 ? <span className="rounded-full bg-oud px-3 py-1 text-sm font-semibold text-cream">Risparmi {formatPrice(saving)}</span> : null}
          </div>
          <ProductActions product={product} />
          <dl className="mt-7 grid grid-cols-3 divide-x divide-ink/10 border-y border-ink/10 py-4">
            <Info label="Intensità" value={product.intensity} />
            <Info label="Durata" value={product.duration} />
            <Info label="Per chi" value={product.gender === 'unisex' ? 'Per tutti' : product.gender === 'donna' ? 'Donna' : 'Uomo'} />
          </dl>
      </ProductScent>
      <RecommendedPairings product={product} products={allProducts} />
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return <div className="px-3 first:pl-0 sm:px-5"><dt className="text-sm text-ink/70">{label}</dt><dd className="mt-0.5 font-semibold">{value}</dd></div>;
}
