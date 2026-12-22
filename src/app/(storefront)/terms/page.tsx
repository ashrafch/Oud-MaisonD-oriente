import type { Metadata } from 'next';
import { LegalPage } from '@/components/storefront/legal-page';
import { legalPages } from '@/lib/content/legal-pages';

export const metadata: Metadata = { title: legalPages.terms.title, description: legalPages.terms.intro, alternates: { canonical: '/terms' } };

export default function Page() {
  return <LegalPage content={legalPages.terms} current="/terms" />;
}
