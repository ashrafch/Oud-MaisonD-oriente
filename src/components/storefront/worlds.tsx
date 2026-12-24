import Image from 'next/image';
import Link from 'next/link';
import type { Category, Product } from '@/types/catalog';

const first = ['donna', 'uomo', 'unisex'];
const rank = (slug: string) => (first.includes(slug) ? first.indexOf(slug) : first.length);

/** Ogni categoria si presenta con la foto di un suo profumo, sempre diversa dalle altre e da quelle già viste nella pagina. */
export function Worlds({ categories, products, exclude = [] }: { categories: Category[]; products: Product[]; exclude?: string[] }) {
  const used = new Set(exclude);
  const worlds = [...categories].sort((a, b) => rank(a.slug) - rank(b.slug)).flatMap((category) => {
    const items = products.filter((product) => product.categories.includes(category.slug));
    const cover = items.filter((product) => !used.has(product.id)).sort((a, b) => Number(b.tags.includes('bestseller')) - Number(a.tags.includes('bestseller')))[0] ?? items[0];
    if (!cover) return [];
    used.add(cover.id);
    return [{ category, cover, count: items.length }];
  });
  if (!worlds.length) return null;

  return (
    <section className="container py-16 lg:py-24" aria-labelledby="mondi-titolo">
      <h2 id="mondi-titolo" className="font-serif text-3xl leading-[1.05] sm:text-5xl" data-reveal>Oppure vai dritto al punto</h2>
      <div className="worlds mt-8">
        {worlds.map(({ category, cover, count }) => (
          <Link key={category.slug} href={`/categories/${category.slug}`} className="world focus-ring" data-reveal>
            <span className="absolute inset-x-0 top-0 h-[80%]"><Image src={cover.image} alt="" fill sizes="(min-width:768px) 400px, 50vw" /></span>
            <div className="p-4 lg:p-6"><h3 className="font-serif text-2xl leading-tight lg:text-4xl">{category.name}</h3><p className="mt-1 text-sm text-cream/85">{count} {count === 1 ? 'prodotto' : 'prodotti'}</p></div>
          </Link>
        ))}
      </div>
    </section>
  );
}
