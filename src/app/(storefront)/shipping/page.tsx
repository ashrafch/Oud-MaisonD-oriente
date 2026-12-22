import type { Metadata } from 'next';
import { LegalPage } from '@/components/storefront/legal-page';
import { legalPages } from '@/lib/content/legal-pages';

export const metadata: Metadata = { title: legalPages.shipping.title, description: legalPages.shipping.intro, alternates: { canonical: '/shipping' } };

export default function Page() {
  return <LegalPage content={legalPages.shipping} current="/shipping" />;
}
