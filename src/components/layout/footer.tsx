import Link from 'next/link';
import { CreditCard, Store, Truck } from 'lucide-react';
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
  const link = 'underline decoration-saffron/60 underline-offset-4 hover:text-accent';

  return (
    <footer className="night overflow-hidden !bg-[#1d0806]">
      <ul className="container grid gap-x-8 gap-y-4 py-8 text-sm text-soft sm:flex sm:justify-between">
        <li className="flex items-center gap-3"><Truck size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /><ShippingPromise /></li>
        <li className="flex items-center gap-3"><Store size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /> Ritiro gratuito in boutique</li>
        <li className="flex items-center gap-3"><CreditCard size={22} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /> Carta, tramite Stripe</li>
      </ul>
      <div className="border-t border-line">
        <div className="container grid grid-cols-2 gap-x-6 gap-y-9 py-12 md:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="max-w-xs font-serif text-3xl leading-tight">Profumi arabi, online e a Bologna.</p>
            <p className="mt-4 text-sm"><a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className={link}>{boutique.address}</a></p>
            {email ? <p className="mt-2 text-sm"><a href={`mailto:${email}`} className={link}>{email}</a></p> : null}
          </div>
          {columns.map((column, index) => (
            <nav key={column.title} aria-label={column.title} className={index === columns.length - 1 ? 'col-span-2 md:col-span-1' : undefined}>
              <p className="font-serif text-2xl text-accent">{column.title}</p>
              <ul className={`mt-1 text-sm text-soft ${index === columns.length - 1 ? 'grid grid-cols-2 gap-x-6 md:block' : ''}`}>
                {column.links.map((item) => <li key={item.href}><Link href={item.href} className="focus-ring inline-flex min-h-11 items-center transition-colors hover:text-accent">{item.label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="container">
        <div className="footer-sign"><span aria-hidden="true" className="wordmark w-[104px] text-cream/90" /></div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pb-5 text-sm text-soft">
          <p>{fiscalData ?? 'OUDÉ Maison D’Oriente'}</p>
          <Link href="/admin" className="focus-ring inline-flex min-h-11 items-center hover:text-accent">Area riservata</Link>
        </div>
      </div>
    </footer>
  );
}
