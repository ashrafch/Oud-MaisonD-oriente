import Link from 'next/link';

export type LegalSection = {
  title: string;
  body: string[];
};

export type LegalPageContent = {
  title: string;
  updatedAt: string;
  intro: string;
  sections: LegalSection[];
};

const pages = [
  { href: '/track', label: 'Segui il tuo ordine' },
  { href: '/faq', label: 'Domande frequenti' },
  { href: '/shipping', label: 'Spedizioni' },
  { href: '/returns', label: 'Resi e rimborsi' },
  { href: '/terms', label: 'Termini di vendita' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/contact', label: 'Contatti' }
];

export function InfoLayout({ current, title, intro, children }: { current: string; title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="day">
      <div className="container grid gap-12 pb-16 pt-8 sm:pt-14 lg:pb-24 lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-20">
        <article className="max-w-3xl">
          <h1 className="font-serif text-5xl leading-none sm:text-7xl">{title}</h1>
          <p className="mt-6 text-lg leading-8 text-soft">{intro}</p>
          {children}
        </article>
        <nav aria-label="Informazioni" className="border-t border-line pt-6 lg:sticky lg:top-32 lg:self-start lg:border-0 lg:pt-3">
          <ul className="grid grid-cols-2 gap-x-6 lg:grid-cols-1">
            {pages.map(({ href, label }) => <li key={href}><Link href={href} aria-current={href === current ? 'page' : undefined} className="inline-flex min-h-11 items-center text-soft transition-colors hover:text-accent aria-[current=page]:font-semibold aria-[current=page]:text-accent">{label}</Link></li>)}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export function LegalPage({ content, current }: { content: LegalPageContent; current: string }) {
  return (
    <InfoLayout current={current} title={content.title} intro={content.intro}>
      <div className="mt-10 grid gap-9">
        {content.sections.map((section) => (
          <section key={section.title}>
            <h2 className="font-serif text-3xl">{section.title}</h2>
            <div className="mt-3 grid gap-3 leading-8 text-soft">
              {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </section>
        ))}
      </div>
      <p className="mt-12 text-sm text-soft">Ultimo aggiornamento: {content.updatedAt}</p>
    </InfoLayout>
  );
}
