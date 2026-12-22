import type { Metadata } from 'next';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AdminLoginForm } from '@/components/admin/login-form';
import { getCurrentAdminSession, isAdminAuthEnabled } from '@/lib/admin/auth';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Area riservata', robots: { index: false } };

export default async function AdminLoginPage() {
  const session = await getCurrentAdminSession();
  if (session && isAdminAuthEnabled()) redirect('/admin');

  return (
    <main className="night relative isolate grid min-h-screen place-items-center overflow-hidden px-4 py-12 lg:place-items-stretch lg:grid-cols-[1fr_1.1fr] lg:p-0">
      <Image src="/scent/atmosphere/bakhoor.webp" alt="" fill priority sizes="100vw" className="-z-10 object-cover object-[82%_50%] opacity-40 lg:opacity-100" />
      <section className="day w-full max-w-md rounded-[24px] p-7 sm:p-9 lg:grid lg:max-w-none lg:content-center lg:rounded-none lg:px-[max(3rem,9vw)]">
        <span aria-hidden="true" className="wordmark w-36" />
        <h1 className="mt-8 font-serif text-4xl leading-tight sm:text-5xl">Il tuo negozio</h1>
        <p className="mt-2 text-soft">Entra con l’email e la password del pannello.</p>
        <div className="mt-7"><AdminLoginForm /></div>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-soft hover:text-accent"><ArrowLeft size={16} aria-hidden="true" /> Torna al negozio</Link>
      </section>
    </main>
  );
}
