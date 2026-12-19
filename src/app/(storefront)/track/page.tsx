import type { Metadata } from 'next';
import { OrderTracker } from '@/components/storefront/order-tracker';

export const metadata: Metadata = { title: 'Segui il tuo ordine', robots: { index: false } };

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ codice?: string | string[] }> }) {
  const { codice } = await searchParams;
  return (
    <section className="container min-h-[60vh] py-10 sm:py-14">
      <h1 className="font-serif text-4xl sm:text-6xl">Segui il tuo ordine</h1>
      <p className="mt-4 max-w-xl leading-7 text-ink/75">Inserisci il codice e l’email: ti diciamo a che punto è.</p>
      <OrderTracker initialCode={typeof codice === 'string' ? codice.slice(0, 40) : ''} />
    </section>
  );
}
