import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { BundleBuilder } from '@/components/storefront/bundle-builder';
import { FragranceFinderQuiz } from '@/components/storefront/fragrance-finder-quiz';
import { RecentlyViewedProducts } from '@/components/storefront/recently-viewed';
import { BoutiqueMotion } from '@/components/storefront/boutique-motion';
import { HeroScentStage } from '@/components/storefront/hero-scent-stage';
import { NoteExplorer, type ExplorerNote } from '@/components/storefront/note-explorer';
import { Worlds } from '@/components/storefront/worlds';
import { Button } from '@/components/ui/button';
import { ProductCard } from '@/components/product/product-card';
import { boutique } from '@/data/boutique';
import { brandsByCount, favour, featuredProducts } from '@/lib/catalog/filters';
import { availableNotes, companionNotes, hasNote } from '@/lib/scent/families';
import { isWearable } from '@/lib/scent/match';
import { selectHeroScents } from '@/lib/scent/hero';
import { getSupabaseCategories, getSupabaseProducts } from '@/lib/supabase/catalog';
import type { Product } from '@/types/catalog';

function explorerNotes(products: Product[]): ExplorerNote[] {
  const shown = new Map<string, number>();
  const found = availableNotes(products.filter((product) => product.stock > 0)).slice(0, 12);
  const families = found.map(({ family }) => family);
  return found.map(({ family, products: available }) => {
    // Lo stesso profumo ha molte note: chi è già comparso lascia il posto agli altri.
    const picks = [...available].sort((a, b) => Number(isWearable(b)) - Number(isWearable(a)) || (shown.get(a.id) ?? 0) - (shown.get(b.id) ?? 0) || favour(b) - favour(a)).slice(0, 3);
    picks.forEach(({ id }) => shown.set(id, (shown.get(id) ?? 0) + 1));
    return {
      id: family.id, label: family.label, arabic: family.arabic, ingredient: family.ingredient, scent: family.scent, glow: family.glow,
      count: products.filter((product) => hasNote(product, family)).length,
      companions: companionNotes(family, families, products),
      picks: picks.map(({ slug, name, image, price }) => ({ slug, name, image, price }))
    };
  });
}

export default async function HomePage() {
  const [categories, products] = await Promise.all([getSupabaseCategories(), getSupabaseProducts()]);
  const featured = featuredProducts(products, 8);

  return (
    <BoutiqueMotion>
      <section className="boutique-hero relative text-cream" aria-labelledby="boutique-heading">
        <HeroScentStage scents={selectHeroScents(products)}>
          <div className="hero-copy flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 id="boutique-heading" className="font-serif text-[2.1rem] leading-none sm:whitespace-nowrap sm:text-4xl">Profumi arabi. <em className="block text-saffron sm:inline">Trova il tuo.</em></h1>
            <div className="flex shrink-0 items-center gap-1 sm:gap-3">
              <Button href="/products" variant="gold" className="whitespace-nowrap">Scopri i profumi <ArrowUpRight size={18} aria-hidden="true" /></Button>
              <Link href="#scopri-la-tua-scia" className="focus-ring inline-flex min-h-11 items-center gap-2 whitespace-nowrap pl-3 text-sm font-medium text-cream/85 transition hover:text-saffron">Aiutami a scegliere <ArrowDown size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </HeroScentStage>
      </section>

      <div className="night">
        <nav aria-label="Marchi" className="brands relative border-b border-line">
          <ul className="scroll-fade container flex gap-x-8 overflow-x-auto py-3 [scrollbar-width:none] lg:justify-between">
            {brandsByCount(products).slice(0, 8).map(({ name }) => <li key={name}><Link href={`/products?marchio=${encodeURIComponent(name)}`} className="focus-ring inline-flex min-h-11 items-center whitespace-nowrap font-serif text-xl text-soft transition-colors hover:text-accent">{name}</Link></li>)}
          </ul>
        </nav>

        <section id="selezione" className="container scroll-mt-28 py-16 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3" data-reveal>
            <h2 className="font-serif text-3xl leading-[1.05] sm:text-5xl">La selezione OUDÉ</h2>
            <Link href="/products" className="boutique-text-link">Tutti i {products.length} prodotti <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
          <div className="rail mt-6" role="group" aria-label="La selezione OUDÉ">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </section>
      </div>

      <NoteExplorer notes={explorerNotes(products)} />
      <div className="night"><Worlds categories={categories} products={products} exclude={featured.map(({ id }) => id)} /></div>
      <div id="scopri-la-tua-scia" className="scroll-mt-16"><FragranceFinderQuiz products={products} /></div>
      <BundleBuilder products={products} />
      <RecentlyViewedProducts />

      <section className="night relative isolate overflow-hidden" aria-labelledby="boutique-titolo">
        <Image src="/scent/atmosphere/bakhoor.webp" alt="" fill sizes="100vw" className="-z-10 object-cover object-[78%_50%] opacity-55 sm:opacity-75 lg:opacity-100" />
        <div className="container flex min-h-[560px] flex-col justify-end py-16 lg:min-h-[700px] lg:justify-center" data-reveal>
          <h2 id="boutique-titolo" className="max-w-2xl font-serif text-5xl leading-none sm:text-7xl">Certi profumi vanno provati sulla pelle.</h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-cream/85">Ti aspettiamo in boutique, in Via Farini 26/D a Bologna. Puoi anche ordinare qui e ritirare da noi, senza spese.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-gold"><MapPin size={18} aria-hidden="true" /> Come arrivare</a>
            <Button href="/about" variant="secondary">Conosci la boutique</Button>
          </div>
        </div>
      </section>
    </BoutiqueMotion>
  );
}
