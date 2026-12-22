import { CheckCircle2, CircleDashed } from 'lucide-react';

const checklist = [
  ['Supabase URL e anon key', 'NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY'],
  ['Supabase service role solo server', 'SUPABASE_SERVICE_ROLE_KEY'],
  ['Stripe secret e webhook', 'STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET'],
  ['PayPal Checkout e webhook', 'PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID, NEXT_PUBLIC_PAYPAL_CLIENT_ID'],
  ['Dominio produzione', 'NEXT_PUBLIC_SITE_URL'],
  ['Email transazionali', 'RESEND_API_KEY'],
  ['WhatsApp assistenza', 'NEXT_PUBLIC_WHATSAPP_NUMBER'],
  ['Email mostrata ai clienti', 'NEXT_PUBLIC_CONTACT_EMAIL'],
  ['Ragione sociale e partita IVA', 'NEXT_PUBLIC_BUSINESS_FISCAL_DATA']
];

export function ProductionSettings() {
  return (
    <section>
      <h1 className="font-serif text-4xl sm:text-5xl">Configurazione tecnica</h1>
      <p className="mt-3 max-w-2xl text-soft">Checklist riservata al profilo sviluppatore per ambiente Vercel, Supabase, Stripe, email e variabili sensibili. L&apos;admin operativo non vede questa sezione.</p>
      <div className="mt-8 grid gap-4">
        {checklist.map(([label, env]) => {
          const configured = env.split(', ').every((key) => Boolean(process.env[key]));
          return (
            <article key={label} className="flex flex-col gap-3 surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">{label}</p>
                <p className="mt-1 break-all text-sm text-soft">{env}</p>
              </div>
              <span className={`inline-flex items-center gap-2 rounded px-3 py-1 text-sm font-semibold ${configured ? 'bg-sage/12 text-sage' : 'bg-saffron/14 text-bark'}`}>
                {configured ? <CheckCircle2 size={16} /> : <CircleDashed size={16} />} {configured ? 'Configurato' : 'Da configurare'}
              </span>
            </article>
          );
        })}
      </div>
    </section>
  );
}
