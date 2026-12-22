import type { Metadata } from 'next';
import Image from 'next/image';
import { ArrowRight, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { boutique } from '@/data/boutique';
import { brandsByCount } from '@/lib/catalog/filters';
import { getSupabaseProducts } from '@/lib/supabase/catalog';

export const metadata: Metadata = {
  title: 'La boutique a Bologna',
  description: 'OUDÉ Maison D’Oriente è una profumeria araba in Via Farini 26/D a Bologna: vieni a provare i profumi o ritira il tuo ordine.',
  alternates: { canonical: '/about' }
};

const reasons = [
  { title: 'Provi prima di scegliere', body: 'Un profumo cambia da pelle a pelle. In boutique lo senti addosso, con calma, e confronti quelli che ti incuriosiscono.' },
  { title: 'Ti aiutiamo a orientarti', body: 'Raccontaci cosa ti piace, un profumo che hai già amato o la persona a cui fare un regalo, e quanto vuoi spendere.' },
  { title: 'Ritiri senza spese', body: 'Ordini dal sito, scegli il ritiro in boutique e ti avvisiamo quando è pronto.' }
];

export default async function AboutPage() {
  const products = await getSupabaseProducts();
  const brands = brandsByCount(products);

  return (
    <div className="night overflow-hidden">
      <section className="container relative isolate grid gap-10 pb-16 pt-8 lg:min-h-[680px] lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pb-24">
        <p aria-hidden="true" lang="ar" dir="rtl" className="arabic pointer-events-none absolute -left-10 top-0 -z-10 text-[42vw] leading-none text-[#4a170f] lg:text-[26rem]">عود</p>
        <div>
          <h1 className="font-serif text-6xl leading-[.95] sm:text-8xl">Una maison araba nel centro di Bologna</h1>
          <p className="mt-7 max-w-lg text-lg leading-8 text-soft">Oud, ambra, rosa, vaniglia, muschio. Da OUDÉ trovi {products.length} prodotti di {brands.length} marchi, scelti per far conoscere la profumeria d’Oriente anche a chi la incontra per la prima volta.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className="btn btn-gold"><MapPin size={18} aria-hidden="true" /> Via Farini 26/D</a>
            <Button href="/products" variant="secondary">Scopri i profumi</Button>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] lg:aspect-[3/4]"><Image src="/scent/atmosphere/attar.webp" alt="Olio profumato, legno di oud, zafferano e una rosa" fill priority sizes="(min-width:1024px) 520px, 100vw" className="object-cover" /></div>
      </section>

      <section className="day" aria-labelledby="visita-titolo">
        <div className="container py-16 lg:py-24">
          <h2 id="visita-titolo" className="max-w-2xl font-serif text-4xl leading-[1.05] sm:text-6xl">Perché passare a trovarci</h2>
          <dl className="mt-10 grid gap-10 md:grid-cols-3">
            {reasons.map(({ title, body }) => <div key={title} className="border-t border-line pt-5"><dt className="font-serif text-3xl leading-tight">{title}</dt><dd className="mt-3 leading-7 text-soft">{body}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="container py-16 lg:py-24" aria-labelledby="marchi-titolo">
        <h2 id="marchi-titolo" className="font-serif text-4xl sm:text-6xl">I marchi in boutique</h2>
        <ul className="mt-8 flex flex-wrap gap-x-9 gap-y-1">
          {brands.map(({ name, count }) => <li key={name}><Link href={`/products?marchio=${encodeURIComponent(name)}`} className="focus-ring group inline-flex min-h-14 items-baseline gap-2 font-serif text-3xl transition-colors hover:text-accent sm:text-4xl">{name}<span className="font-sans text-sm text-soft">{count}</span></Link></li>)}
        </ul>
        <Link href="/contact" className="boutique-text-link mt-10">Hai una domanda? Contattaci <ArrowRight size={17} aria-hidden="true" /></Link>
      </section>
    </div>
  );
}
