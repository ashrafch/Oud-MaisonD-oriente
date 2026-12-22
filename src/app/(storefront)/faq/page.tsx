import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import { JsonLd } from '@/components/storefront/json-ld';
import { InfoLayout } from '@/components/storefront/legal-page';
import { Button } from '@/components/ui/button';
import { legalPages } from '@/lib/content/legal-pages';
import { faqJsonLd } from '@/lib/seo/json-ld';

const { title, intro, sections } = legalPages.faq;
export const metadata: Metadata = { title, description: intro, alternates: { canonical: '/faq' } };

export default function Page() {
  return (
    <InfoLayout current="/faq" title={title} intro={intro}>
      <JsonLd data={faqJsonLd(sections)} />
      <div className="mt-10">
        {sections.map((section, index) => (
          <details key={section.title} className="answer" open={index === 0}>
            <summary className="text-lg">{section.title} <Plus size={20} aria-hidden="true" /></summary>
            <div className="grid gap-3 pb-6 leading-8 text-soft">{section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
          </details>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap items-center gap-4"><p className="font-serif text-2xl">Non hai trovato la risposta?</p><Button href="/contact">Contattaci</Button></div>
    </InfoLayout>
  );
}
