import { Button } from '@/components/ui/button';

export default function CheckoutCancelPage() {
  return <section className="container grid min-h-[50vh] content-center justify-items-center py-16 text-center"><h1 className="font-serif text-4xl sm:text-6xl">Pagamento annullato</h1><p className="mt-4 text-ink/75">Non ti è stato addebitato nulla e il carrello è ancora qui.</p><Button href="/checkout" className="mt-6">Riprova il pagamento</Button></section>;
}
