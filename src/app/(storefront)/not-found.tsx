import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <section className="night relative isolate overflow-hidden">
      <p aria-hidden="true" className="absolute inset-0 -z-10 grid place-items-center font-serif text-[58vw] leading-none text-[#3d130c] lg:text-[34rem]">404</p>
      <div className="container grid min-h-[70vh] content-center justify-items-center gap-6 py-16 text-center">
        <h1 className="max-w-2xl font-serif text-5xl leading-none sm:text-7xl">Questa scia si è persa</h1>
        <p className="max-w-md text-lg leading-8 text-soft">La pagina non esiste più, oppure il profumo è stato tolto dal catalogo. Gli altri ti aspettano qui.</p>
        <div className="flex flex-wrap justify-center gap-3"><Button href="/products" variant="gold">Scopri i profumi</Button><Button href="/" variant="secondary">Torna all’inizio</Button></div>
      </div>
    </section>
  );
}
