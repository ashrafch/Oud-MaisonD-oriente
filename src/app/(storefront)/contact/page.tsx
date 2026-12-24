import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Mail, MapPin, MessageCircle, PackageSearch, Store } from 'lucide-react';
import { boutique, whatsappUrl } from '@/data/boutique';

export const metadata: Metadata = {
  title: 'Contatti',
  description: 'Come trovare e contattare OUDÉ Maison D’Oriente, in Via Farini 26/D a Bologna.',
  alternates: { canonical: '/contact' }
};

export default function ContactPage() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const whatsapp = whatsappUrl('Ciao! Vorrei un consiglio su un profumo.');
  const fiscalData = process.env.NEXT_PUBLIC_BUSINESS_FISCAL_DATA;
  // Compaiono solo i recapiti davvero configurati.
  const ways = [
    { icon: MapPin, title: 'Vieni in boutique', detail: boutique.address, href: boutique.mapsUrl },
    ...(whatsapp ? [{ icon: MessageCircle, title: 'Scrivici su WhatsApp', detail: `+${boutique.whatsapp}`, href: whatsapp }] : []),
    ...(email ? [{ icon: Mail, title: 'Scrivici un’email', detail: email, href: `mailto:${email}` }] : []),
    { icon: PackageSearch, title: 'Segui il tuo ordine', detail: 'Con il codice e la tua email', href: '/track' },
    { icon: Store, title: 'Domande frequenti', detail: 'Pagamenti, spedizioni, resi', href: '/faq' }
  ];

  return (
    <div className="night relative isolate overflow-hidden">
      <Image src="/scent/atmosphere/bakhoor.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[80%_50%] opacity-35 lg:opacity-80" />
      <section className="container pb-16 pt-8 sm:pt-14 lg:min-h-[760px] lg:pb-24">
        <h1 className="font-serif text-6xl leading-[.95] sm:text-8xl">Parliamone</h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-soft">Un dubbio su un profumo, un regalo da scegliere, un ordine da seguire. Per un acquisto già fatto, tieni a portata di mano il codice dell’ordine.</p>
        <ul className="mt-10 max-w-xl">
          {ways.map(({ icon: Icon, title, detail, href }) => {
            const content = <><Icon size={24} strokeWidth={1.4} className="shrink-0 text-accent" aria-hidden="true" /><span className="flex-1"><span className="block font-serif text-3xl leading-tight">{title}</span><span className="mt-1 block text-soft">{detail}</span></span><ArrowUpRight size={20} aria-hidden="true" className="shrink-0 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1" /></>;
            const style = 'focus-ring group flex items-center gap-5 border-t border-line py-5 transition-colors hover:text-accent';
            return <li key={href}>{href.startsWith('/') ? <Link href={href} className={style}>{content}</Link> : <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className={style}>{content}</a>}</li>;
          })}
        </ul>
        {fiscalData ? <p className="mt-8 text-sm text-soft">{fiscalData}</p> : null}
      </section>
    </div>
  );
}
