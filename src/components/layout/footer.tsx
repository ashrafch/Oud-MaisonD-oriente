import Link from 'next/link';
import { boutique } from '@/data/boutique';
import type { Category } from '@/types/catalog';

const serviceColumns = [
  { title: 'Il tuo ordine', links: [
    { label: 'Segui il tuo ordine', href: '/track' },
    { label: 'Spedizioni', href: '/shipping' },
    { label: 'Resi e rimborsi', href: '/returns' },
    { label: 'Domande frequenti', href: '/faq' }
  ] },
  { title: 'OUDE', links: [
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

  return (
    <footer className="bg-[#1d0806] text-cream">
      <div className="container grid gap-10 py-12 sm:grid-cols-3 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="sm:col-span-3 lg:col-span-1">
          <p className="font-serif text-4xl">OUDE</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-cream/75">Profumi arabi e consigli per scegliere. Online e nella nostra boutique a Bologna.</p>
          <p className="mt-4 text-sm"><a href={boutique.mapsUrl} target="_blank" rel="noreferrer" className="underline decoration-saffron/60 underline-offset-4 hover:text-saffron">{boutique.address}</a></p>
          {email ? <p className="mt-2 text-sm"><a href={`mailto:${email}`} className="underline decoration-saffron/60 underline-offset-4 hover:text-saffron">{email}</a></p> : null}
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="font-serif text-xl text-saffron">{column.title}</p>
            <ul className="mt-2 text-sm text-cream/80">
              {column.links.map((link) => <li key={link.href}><Link href={link.href} className="focus-ring inline-flex min-h-10 items-center transition-colors hover:text-saffron">{link.label}</Link></li>)}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-cream/10">
        <div className="container flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-4 text-sm text-cream/65">
          <p>{fiscalData ?? 'OUDÉ Maison D’Oriente'}</p>
          <Link href="/admin" className="focus-ring inline-flex min-h-10 items-center hover:text-saffron">Area riservata</Link>
        </div>
      </div>
    </footer>
  );
}
