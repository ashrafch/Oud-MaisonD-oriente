import { CheckCircle2 } from 'lucide-react';
import { ClearCart } from '@/components/storefront/clear-cart';
import { Button } from '@/components/ui/button';
import { orderCode } from '@/lib/orders/workflow';

type SuccessPageProps = { searchParams: Promise<{ order?: string | string[]; payment?: string }> };

export default async function CheckoutSuccessPage({ searchParams }: SuccessPageProps) {
  const { order, payment } = await searchParams;
  const isPaid = payment === 'paypal' || payment === 'stripe';
  const code = typeof order === 'string' && /^[0-9a-f-]{8,36}$/i.test(order) ? orderCode(order) : undefined;
  const steps = isPaid
    ? ['Ricevi l’email di conferma', 'Prepariamo i tuoi profumi', 'Ti scriviamo quando partono o sono pronti da ritirare']
    : ['Controlliamo la disponibilità', 'Ti contattiamo per confermare e concordare il pagamento', 'Prepariamo l’ordine'];

  return (
    <section className="container pb-16 pt-12 sm:pt-20 lg:pb-24">
      {code && typeof order === 'string' ? <ClearCart order={order} /> : null}
      <div className="mx-auto max-w-2xl text-center">
        <CheckCircle2 size={44} strokeWidth={1.3} className="mx-auto text-emerald-700" aria-hidden="true" />
        <h1 className="mt-5 font-serif text-5xl leading-none sm:text-7xl">{isPaid ? 'Grazie per il tuo ordine' : 'Richiesta ricevuta'}</h1>
        {code ? <p className="mt-6 text-ink/75">Il tuo codice ordine<strong className="mt-1 block select-all text-3xl tracking-wide text-ink">{code}</strong></p> : null}
        <ol className="surface mt-8 grid gap-4 p-6 text-left">
          {steps.map((step, index) => <li key={step} className="flex items-center gap-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-oud text-sm font-bold text-cream">{index + 1}</span>{step}</li>)}
        </ol>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {code ? <Button href={`/track?codice=${code}`}>Segui il tuo ordine</Button> : null}
          <Button href="/products" variant="secondary">Torna ai profumi</Button>
        </div>
      </div>
    </section>
  );
}
