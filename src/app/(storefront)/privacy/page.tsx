import type { Metadata } from 'next';
import { LegalPage } from '@/components/storefront/legal-page';
import { legalPages } from '@/lib/content/legal-pages';

export const metadata: Metadata = { title: legalPages.privacy.title, description: legalPages.privacy.intro, alternates: { canonical: '/privacy' } };

export default function Page() {
  return <LegalPage content={legalPages.privacy} current="/privacy" />;
}
