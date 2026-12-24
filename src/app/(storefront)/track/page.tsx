import type { Metadata } from 'next';
import { InfoLayout } from '@/components/storefront/legal-page';
import { OrderTracker } from '@/components/storefront/order-tracker';

export const metadata: Metadata = { title: 'Segui il tuo ordine', robots: { index: false } };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ codice?: string | string[] }> }) {
  const { codice } = await searchParams;
  return (
    <InfoLayout current="/track" title="Segui il tuo ordine" intro="Inserisci il codice e l’email: ti diciamo a che punto è.">
      <OrderTracker initialCode={typeof codice === 'string' ? codice.slice(0, 40) : ''} />
    </InfoLayout>
  );
}
