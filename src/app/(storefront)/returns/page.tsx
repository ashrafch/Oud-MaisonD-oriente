import type { Metadata } from 'next';
import { LegalPage } from '@/components/storefront/legal-page';
import { legalPages } from '@/lib/content/legal-pages';

export const metadata: Metadata = { title: legalPages.returns.title, description: legalPages.returns.intro, alternates: { canonical: '/returns' } };

export default function Page() {
  return <LegalPage content={legalPages.returns} current="/returns" />;
}
