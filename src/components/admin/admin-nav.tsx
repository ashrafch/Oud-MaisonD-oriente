'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BadgePercent, Boxes, ClipboardList, FileText, Home, Layers3, Menu, Megaphone, Package, Settings, Tag, Truck, UsersRound, X } from 'lucide-react';
import { getOrderStage, isOpenStage } from '@/lib/orders/workflow';
import { cn } from '@/lib/utils/cn';
import { LogoutButton } from './logout-button';
import { isAwaitingCard } from './order-detail';
import { useAdminOrders } from './use-admin-orders';

const groups = [
  { title: 'Ogni giorno', links: [
    { href: '/admin', label: 'Oggi', icon: Home },
    { href: '/admin/orders', label: 'Ordini', icon: ClipboardList },
    { href: '/admin/customers', label: 'Clienti', icon: UsersRound }
  ] },
  { title: 'Catalogo', links: [
    { href: '/admin/products', label: 'Prodotti', icon: Package },
    { href: '/admin/inventory', label: 'Magazzino', icon: Boxes },
    { href: '/admin/categories', label: 'Categorie', icon: Tag }
  ] },
  { title: 'Vendite', links: [
    { href: '/admin/discounts', label: 'Codici sconto', icon: BadgePercent },
    { href: '/admin/shipping', label: 'Spedizione', icon: Truck },
    { href: '/admin/social', label: 'Testi per i social', icon: Megaphone }
  ] },
  { title: 'Bozze', links: [
    { href: '/admin/collections', label: 'Collezioni', icon: Layers3 },
    { href: '/admin/content', label: 'Pagine', icon: FileText }
  ] }
];

type AdminNavProps = { name: string; isSuperAdmin: boolean; authDisabled: boolean };

export function AdminNav(props: AdminNavProps) {
  const pathname = usePathname();
  const drawer = useRef<HTMLDialogElement>(null);
  const { orders } = useAdminOrders();
  const toHandle = orders.filter((order) => { const stage = getOrderStage(order); return isOpenStage(stage) && stage !== 'shipped' && !isAwaitingCard(order); }).length;

  useEffect(() => { drawer.current?.close(); }, [pathname]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 overflow-y-auto border-r border-ink/10 bg-white p-4 lg:block">
        <p className="px-3 pb-5 pt-1"><span aria-hidden="true" className="wordmark w-24" /><span className="sr-only">OUDÉ</span></p>
        <NavContent {...props} pathname={pathname} toHandle={toHandle} />
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-ink/10 bg-white px-4 py-2 lg:hidden">
        <p><span aria-hidden="true" className="wordmark w-20" /><span className="sr-only">OUDÉ</span></p>
        <div className="flex items-center gap-1">
          <Link href="/admin/orders" className="chip !min-h-11">Ordini{toHandle ? <Badge total={toHandle} /> : null}</Link>
          <button type="button" className="icon-btn" aria-label="Apri il menu" onClick={() => drawer.current?.showModal()}><Menu size={22} /></button>
        </div>
      </header>
      <dialog ref={drawer} aria-label="Menu del pannello" className="m-0 ml-auto h-dvh max-h-none w-[300px] max-w-[86vw] overflow-y-auto bg-white p-4 text-ink backdrop:bg-ink/55 lg:hidden" onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
        <div className="mb-2 flex items-center justify-between"><p className="px-3 font-semibold text-lg">Menu</p><button type="button" className="icon-btn" aria-label="Chiudi il menu" onClick={() => drawer.current?.close()}><X size={20} /></button></div>
        <NavContent {...props} pathname={pathname} toHandle={toHandle} />
      </dialog>
    </>
  );
}

function Badge({ total }: { total: number }) {
  return <span className="ml-auto min-w-6 rounded-full bg-oud px-1.5 py-0.5 text-center text-xs font-bold text-white">{total}<span className="sr-only"> da gestire</span></span>;
}

function NavContent({ name, isSuperAdmin, authDisabled, pathname, toHandle }: AdminNavProps & { pathname: string; toHandle: number }) {
  const shown = isSuperAdmin ? [...groups, { title: 'Sviluppatore', links: [{ href: '/admin/settings', label: 'Configurazione', icon: Settings }] }] : groups;
  return (
    <div className="flex min-h-[calc(100%-60px)] flex-col">
      <nav aria-label="Pannello" className="grid gap-4">
        {shown.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1 text-xs font-semibold text-ink/65">{group.title}</p>
            {group.links.map(({ href, label, icon: Icon }) => {
              const active = href === '/admin' ? pathname === href : pathname.startsWith(href);
              return (
                <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={cn('flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors', active ? 'bg-oud/10 text-oud' : 'hover:bg-mist')}>
                  <Icon size={18} aria-hidden="true" /> {label}
                  {href === '/admin/orders' && toHandle ? <Badge total={toHandle} /> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="mt-auto grid gap-2 border-t border-ink/10 pt-4">
        <p className="truncate px-3 text-sm text-ink/70">{name}</p>
        {authDisabled ? <p className="px-3 text-xs text-oud">Accesso disattivato in locale.</p> : null}
        <Link href="/" className="btn btn-outline">Vedi il negozio</Link>
        <LogoutButton />
      </div>
    </div>
  );
}
