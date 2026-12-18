'use client';

import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import { categories } from '@/data/catalog';
import { cn } from '@/lib/utils/cn';
import { HeaderActions } from './header-actions';

const activeCls =
  'bg-[linear-gradient(135deg,rgba(255,250,242,0.92),rgba(234,220,200,0.58))] text-ink shadow-[0_12px_30px_rgba(35,27,23,0.12)] ring-1 ring-white/65';

const catalogGroups = [
  { title: 'Per famiglia', slugs: ['oud', 'gourmand'] },
  { title: 'Casa e regali', slugs: ['set-regalo', 'casa'] }
];
const findCat = (slug: string) => categories.find((category) => category.slug === slug);

const stageActiveCls = 'text-saffron';

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [leftStage, setLeftStage] = useState(false);
  const catalogTrigger = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const updateHeader = () => {
      setIsScrolled(window.scrollY > 12);
      const stage = document.querySelector('.cine');
      setLeftStage(!stage || stage.getBoundingClientRect().bottom < 90);
    };
    updateHeader();
    window.addEventListener('scroll', updateHeader, { passive: true });
    return () => window.removeEventListener('scroll', updateHeader);
  }, [pathname]);

  useEffect(() => {
    setCatalogOpen(false);
  }, [pathname]);

  const isHome = pathname === '/';
  const onStage = isHome && !leftStage;
  const currentCls = onStage ? stageActiveCls : activeCls;
  const catalogActive = pathname.startsWith('/products') || pathname.startsWith('/categories');

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b transition-all duration-300',
          onStage
            ? cn('border-transparent text-cream', isScrolled && 'bg-[#1d0806]/85 backdrop-blur-md xl:bg-transparent xl:backdrop-blur-none')
            : isScrolled
            ? 'border-ink/10 bg-cream/95 shadow-[0_8px_30px_rgba(23,20,18,0.06)] backdrop-blur-md'
            : 'border-ink/10 bg-cream'
        )}
      >
        <div
          className={cn(
            'overflow-hidden border-b transition-all duration-300',
            onStage ? 'border-cream/10 text-cream/75' : 'border-saffron/18 bg-[rgba(201,155,69,0.16)] text-ink/70',
            isScrolled ? 'max-h-0 opacity-0' : 'max-h-10 opacity-100'
          )}
        >
          <div className="container flex min-h-9 items-center justify-center text-center text-[12px] font-semibold uppercase tracking-widest">
            Profumi arabi a Bologna · Acquista online o ritira in boutique
          </div>
        </div>

        <div className={cn('container flex items-center justify-between gap-3 transition-all duration-300 md:gap-6', isScrolled ? 'h-14 md:h-16' : 'h-16 md:h-[76px]')}>
          <Link href="/" className="focus-ring group flex min-w-0 items-center gap-3">
            <Image
              src="/brand/oude-logo.jpg"
              alt="OUDE"
              width={80}
              height={80}
              className={cn('shrink-0 rounded object-cover transition-all duration-300 group-hover:scale-105', isScrolled ? 'h-9 w-9 md:h-10 md:w-10' : 'h-10 w-10 md:h-11 md:w-11')}
              priority
            />
            <span className="grid min-w-0 leading-none">
              <span className="truncate font-serif text-xl font-semibold md:text-2xl">OUDE</span>
              <span className="mt-1 hidden text-[11px] font-semibold uppercase tracking-widest opacity-60 sm:block">
                Maison D&apos;Oriente
              </span>
            </span>
          </Link>

          <nav className={cn('hidden items-center gap-5 text-sm font-semibold xl:flex', onStage ? 'text-cream/90' : 'text-ink/70')}>
            <NavLink onStage={onStage} href="/" active={pathname === '/'}>Maison</NavLink>

            <div className="relative" onMouseEnter={() => setCatalogOpen(true)} onMouseLeave={event => { if (!event.currentTarget.contains(document.activeElement)) setCatalogOpen(false); }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setCatalogOpen(false); }} onKeyDown={event => { if (event.key === 'Escape') { setCatalogOpen(false); catalogTrigger.current?.focus(); } }}>
              <button
                ref={catalogTrigger}
                type="button"
                onClick={() => setCatalogOpen(open => !open)}
                aria-controls="boutique-catalog-menu"
                aria-expanded={catalogOpen}
                className={cn('focus-ring nav-underline relative flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 transition hover:text-saffron', catalogActive ? currentCls : '')}
              >
                Catalogo <ChevronDown size={14} className={cn('transition-transform duration-200', catalogOpen ? 'rotate-180' : '')} />
              </button>
              {catalogOpen ? (
                <div id="boutique-catalog-menu" className="absolute left-1/2 top-full z-50 w-[560px] -translate-x-1/2 pt-3">
                  <div className="grid grid-cols-[1fr_1fr_1.15fr] gap-5 rounded-2xl border border-ink/12 bg-cream p-6 text-ink shadow-[0_30px_70px_rgba(23,20,18,0.22)]">
                    {catalogGroups.map((group) => (
                      <div key={group.title}>
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-oud/80">{group.title}</p>
                        <ul className="grid gap-0.5">
                          {group.slugs.map((slug) => {
                            const category = findCat(slug);
                            if (!category) return null;
                            return (
                              <li key={slug}>
                                <Link href={`/categories/${slug}`} className="block rounded-lg px-2.5 py-2 text-[13px] font-medium normal-case tracking-normal text-ink/80 transition hover:bg-white hover:text-oud">
                                  {category.name}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                    <Link href="/products" className="flex flex-col justify-between rounded-xl bg-oud p-4 text-cream transition hover:bg-bark">
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-cream/70">Boutique OUDE</span>
                      <span className="mt-6 font-serif text-2xl leading-tight normal-case tracking-normal">Tutto il catalogo</span>
                      <span className="mt-1 text-[12px] normal-case tracking-normal text-cream/75">Esplora tutte le fragranze →</span>
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>

            <NavLink onStage={onStage} href="/categories/uomo" active={pathname === '/categories/uomo'}>Uomo</NavLink>
            <NavLink onStage={onStage} href="/categories/donna" active={pathname === '/categories/donna'}>Donna</NavLink>
            <NavLink onStage={onStage} href="/categories/unisex" active={pathname === '/categories/unisex'}>Unisex</NavLink>
            <NavLink onStage={onStage} href="/about" active={pathname === '/about'}>Boutique</NavLink>
          </nav>

          <HeaderActions onStage={onStage} />
        </div>

        <nav aria-label="Navigazione mobile" className={cn('border-t transition-all duration-300 xl:hidden', onStage ? 'border-cream/10 text-cream/85' : 'border-ink/8 bg-cream/60 text-ink/70')}>
          <div className="container flex gap-4 overflow-x-auto py-3 text-sm font-semibold [scrollbar-width:none]">
            <MobileNavLink onStage={onStage} href="/" active={pathname === '/'}>Maison</MobileNavLink>
            <MobileNavLink onStage={onStage} href="/products" active={pathname === '/products' || pathname.startsWith('/products/')}>Catalogo</MobileNavLink>
            {categories.map((category) => (
              <MobileNavLink onStage={onStage} key={category.slug} href={`/categories/${category.slug}`} active={pathname === `/categories/${category.slug}`}>
                {category.name}
              </MobileNavLink>
            ))}
            <MobileNavLink onStage={onStage} href="/about" active={pathname === '/about'}>Boutique</MobileNavLink>
          </div>
        </nav>
      </header>
      {isHome ? null : <div aria-hidden="true" className="h-[145px] md:h-[157px] xl:h-[112px]" />}
    </>
  );
}

function NavLink({ href, children, active = false, onStage = false }: { href: string; children: ReactNode; active?: boolean; onStage?: boolean }) {
  return (
    <Link
      className={cn(
        'nav-underline relative whitespace-nowrap rounded-full px-2.5 py-1 transition hover:text-saffron',
        active && onStage ? stageActiveCls : active
          ? `${activeCls} before:absolute before:inset-x-2 before:bottom-0 before:h-px before:bg-[linear-gradient(90deg,transparent,rgba(201,155,69,0.95),transparent)] before:content-[""]`
          : ''
      )}
      href={href}
      aria-current={active ? 'page' : undefined}
    >
      {children}
    </Link>
  );
}

function MobileNavLink({ href, children, active = false, onStage = false }: { href: string; children: ReactNode; active?: boolean; onStage?: boolean }) {
  return (
    <Link
      className={cn(
        'nav-underline relative shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 transition hover:text-saffron',
        active && onStage ? stageActiveCls : active
          ? `${activeCls} before:absolute before:inset-x-2 before:bottom-0 before:h-px before:bg-[linear-gradient(90deg,transparent,rgba(201,155,69,0.95),transparent)] before:content-[""]`
          : ''
      )}
      href={href}
      aria-current={active ? 'page' : undefined}
    >
      {children}
    </Link>
  );
}
