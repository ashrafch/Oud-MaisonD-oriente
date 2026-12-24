import { Button } from '@/components/ui/button';

export default function CheckoutCancelPage() {
  return (
    <section className="container grid min-h-[60vh] content-center justify-items-center py-16 text-center">
      <h1 className="font-serif text-5xl leading-none sm:text-7xl">Pagamento annullato</h1>
      <p className="mt-5 max-w-md leading-7 text-soft">Non ti è stato addebitato nulla. Il carrello e i tuoi dati sono ancora qui.</p>
      <Button href="/checkout" className="mt-8">Riprova il pagamento</Button>
    </section>
  );
}
