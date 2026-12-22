import Link from 'next/link';
import { CreditCard, PackageSearch, Store, Truck } from 'lucide-react';
import { ShippingPromise } from '@/components/storefront/shipping-promise';
import { boutique } from '@/data/boutique';
import type { Category } from '@/types/catalog';

const serviceColumns = [
  { title: 'Il tuo ordine', links: [
    { label: 'Segui il tuo ordine', href: '/track' },
    { label: 'Spedizioni', href: '/shipping' },
    { label: 'Resi e rimborsi', href: '/returns' },
    { label: 'Domande frequenti', href: '/faq' }
  ] },
  { title: 'Maison', links: [
    { label: 'La boutique', href: '/about' },
    { label: 'Contatti', href: '/contact' },
    { label: 'Privacy', href: '/privacy' },
    { label: 'Termini di vendita', href: '/terms' }
  ] }
];

const footerCategories = ['donna', 'uomo', 'casa', 'set-regalo'];

export function Footer({ categories }: { categories: Category[] }) {
  const columns = [
    { title: 'Profumi', links: [
      { label: 'Tutti i profumi', href: '/products' },
      ...categories.filter(({ slug }) => footerCategories.includes(slug)).map(({ name, slug }) => ({ label: name, href: `/categories/${slug}` }))
    ] },
    ...serviceColumns
  ];
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const fiscalData = process.env.NEXT_PUBLIC_BUSINESS_FISCAL_DATA;
  const link = 'underline decoration-saffron/60 underline-offset-4 hover:text-saffron';

  return (
    <footer className="night overflow-hidden !bg-[#1d0806]">
      <ul className="container grid grid-cols-2 gap-x-6 gap-y-5 py-8 text-sm text-soft lg:grid-cols-4">
        <li className="flex items-center gap-3"><Truck size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /><ShippingPromise /></li>
        <li className="flex items-center gap-3"><Store size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /> Ritiro gratuito in boutique</li>
        <li className="flex items-center gap-3"><CreditCard size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /> Carta, tramite Stripe</li>
        <li><Link href="/track" className="flex min-h-11 items-center gap-3 hover:text-saffron"><PackageSearch size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /> Segui il tuo ordine</Link></li>
      </ul>
      <div className="border-t border-line">
        <div className="container grid grid-cols-2 gap-x-6 gap-y-9 py-11 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="max-w-xs font-serif text-3xl leading-tight">Profumi arabi, online e a Bologna.</p>
            <p className="mt-4 text-sm"><a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className={link}>{boutique.address}</a></p>
            {email ? <p className="mt-2 text-sm"><a href={`mailto:${email}`} className={link}>{email}</a></p> : null}
          </div>
          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <p className="font-serif text-2xl text-accent">{column.title}</p>
              <ul className="mt-1 text-sm text-soft">
                {column.links.map((item) => <li key={item.href}><Link href={item.href} className="focus-ring inline-flex min-h-11 items-center transition-colors hover:text-saffron">{item.label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="container">
        <span aria-hidden="true" className="wordmark w-full text-[#4a170f]" />
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4 text-sm text-soft">
          <p>{fiscalData ?? 'OUDÉ Maison D’Oriente'}</p>
          <Link href="/admin" className="focus-ring inline-flex min-h-11 items-center hover:text-saffron">Area riservata</Link>
        </div>
      </div>
    </footer>
  );
}
