'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useSelectedLayoutSegment } from 'next/navigation';
import { ArrowRight, ChevronDown, Gift, Heart, MapPin, Menu, PackageSearch, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { SearchDialog } from '@/components/storefront/search-dialog';
import { SideSheet } from '@/components/ui/side-sheet';
import { useCartStore } from '@/lib/cart/store';
import { useMounted } from '@/lib/cart/use-mounted';
import { cn } from '@/lib/utils/cn';
import type { Category } from '@/types/catalog';

type Brand = { name: string; count: number };

// Le pagine dove si guarda e si sceglie; pagamento, ordine e informazioni restano chiari.
const dayPages = ['cart', 'checkout', 'track', 'faq', 'shipping', 'returns', 'privacy', 'terms'];
const audience = ['donna', 'uomo', 'unisex'];
const home = ['casa', 'set-regalo'];

// Le categorie create dal pannello non hanno un gruppo: finiscono in "Per carattere".
const menuGroups = (categories: Category[]) => [
  { title: 'Per chi', items: categories.filter(({ slug }) => audience.includes(slug)) },
  { title: 'Per carattere', items: categories.filter(({ slug }) => !audience.includes(slug) && !home.includes(slug)) },
  { title: 'Casa e regali', items: categories.filter(({ slug }) => home.includes(slug)) }
].map(({ title, items }) => ({ title, links: items.map(({ name, slug }) => ({ label: name, href: `/categories/${slug}` })) }));

const helpers = [
  { icon: Sparkles, label: 'Trova il tuo profumo', detail: 'Quattro domande, tre proposte', href: '/#scopri-la-tua-scia' },
  { icon: Gift, label: 'Componi la tua selezione', detail: 'Più profumi, per te o da regalare', href: '/#componi' }
];

const brandHref = (name: string) => `/products?marchio=${encodeURIComponent(name)}`;

export function Header({ brands, categories }: { brands: Brand[]; categories: Category[] }) {
  const groups = menuGroups(categories);
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [leftStage, setLeftStage] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  // Non dal pathname: quando Vercel rigenera la home sul server non vale '/', e React non corregge le classi già scritte.
  const segment = useSelectedLayoutSegment();
  const isHome = segment === null;
  const isNight = isHome || !dayPages.includes(segment);
  const onStage = isHome && !leftStage && !panelOpen;

  useEffect(() => {
    const update = () => {
      setIsScrolled(window.scrollY > 12);
      const stage = document.querySelector('.cine');
      setLeftStage(!stage || stage.getBoundingClientRect().bottom < 90);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [pathname]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setPanelOpen(false); trigger.current?.focus(); } };
    const onPointer = (event: PointerEvent) => { if (!header.current?.contains(event.target as Node)) setPanelOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onPointer); };
  }, [panelOpen]);

  const close = () => { setPanelOpen(false); setMenuOpen(false); setSearchOpen(false); };
  useEffect(close, [pathname]);

  return (
    <>
      <header
        ref={header}
        className={cn('fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300',
          isNight ? 'night' : 'day', onStage ? cn('border-transparent', isScrolled ? '!bg-[#1d0806]/85 backdrop-blur-md' : '!bg-transparent') : 'border-line')}
        onMouseLeave={() => setPanelOpen(false)}
        onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPanelOpen(false); }}
      >
        <p className={cn('overflow-hidden px-4 text-center text-xs font-medium leading-9 transition-all duration-300', 'text-soft', isScrolled ? 'max-h-0' : 'max-h-9')}>
          Acquista online o ritira in boutique a Bologna
        </p>

        <div className={cn('container flex items-center justify-between gap-4 transition-all duration-300', isScrolled ? 'h-16' : 'h-16 lg:h-[76px]')}>
          <div className="flex items-center gap-1 lg:gap-0">
            <button type="button" aria-label="Apri il menu" className="icon-btn -ml-3 lg:hidden" onClick={() => setMenuOpen(true)}><Menu size={22} /></button>
            <Link href="/" className="focus-ring flex items-center gap-3">
              <span className="sr-only">OUDÉ Maison D&apos;Oriente</span>
              <span aria-hidden="true" className="wordmark w-[92px] lg:w-[104px]" />
              <span aria-hidden="true" className="hidden border-l border-line pl-3 text-sm leading-tight text-soft xl:block">Maison<br />D&apos;Oriente</span>
            </Link>
          </div>

          <nav aria-label="Principale" className="hidden items-center gap-1 text-[15px] font-semibold lg:flex">
            <button
              ref={trigger}
              type="button"
              aria-expanded={panelOpen}
              aria-controls="menu-profumi"
              className={cn('focus-ring flex min-h-11 items-center gap-1.5 px-4 transition-colors hover:text-accent', (pathname.startsWith('/products') || pathname.startsWith('/categories')) && 'text-accent')}
              // Il passaggio del mouse ha già aperto il pannello: con il mouse il clic non deve richiuderlo.
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setPanelOpen(true); }}
              onClick={(event) => setPanelOpen((open) => (event.detail ? true : !open))}
            >
              Profumi <ChevronDown size={16} className={cn('transition-transform duration-200', panelOpen && 'rotate-180')} aria-hidden="true" />
            </button>
            {['donna', 'uomo', 'casa'].flatMap((slug) => categories.filter((category) => category.slug === slug)).map(({ name, slug }) => (
              <NavLink key={slug} href={`/categories/${slug}`} pathname={pathname}>{name.split(' & ')[0]}</NavLink>
            ))}
            <NavLink href="/about" pathname={pathname}>La boutique</NavLink>
          </nav>

          <HeaderActions onSearch={() => setSearchOpen(true)} />
        </div>

        <div id="menu-profumi" className="mega-panel hidden lg:block" data-open={panelOpen || undefined} inert={!panelOpen}>
          <div className="container grid grid-cols-[1fr_1fr_1.5fr_1.4fr] gap-10 py-9">
            <div className="grid content-start gap-7">
              <LinkGroup title={groups[0].title} links={groups[0].links} onNavigate={close} />
              <Link href="/products" onClick={close} className="boutique-text-link justify-self-start">Tutti i profumi <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
            <div className="grid content-start gap-7">
              {groups.slice(1).map((group) => <LinkGroup key={group.title} {...group} onNavigate={close} />)}
            </div>
            <div>
              <p className="text-sm text-soft">Marchi</p>
              <ul className="mt-2 grid grid-cols-2 gap-x-6">
                {brands.slice(0, 10).map((brand) => (
                  <li key={brand.name}><Link href={brandHref(brand.name)} onClick={close} className="focus-ring flex min-h-11 items-center justify-between gap-2 font-semibold transition-colors hover:text-accent">{brand.name} <span className="text-sm font-normal text-soft">{brand.count}</span></Link></li>
                ))}
              </ul>
            </div>
            <div className="grid content-start gap-3">
              {helpers.map(({ icon: Icon, label, detail, href }) => (
                <Link key={href} href={href} onClick={close} className="helper-link focus-ring">
                  <Icon size={22} className="shrink-0 text-saffron" aria-hidden="true" />
                  <span><span className="block font-serif text-2xl leading-tight">{label}</span><span className="mt-0.5 block text-sm text-cream/80">{detail}</span></span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </header>
      {isHome ? null : <div aria-hidden="true" className={cn('h-[101px] lg:h-[113px]', isNight ? 'night' : 'day')} />}
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

      <SideSheet open={menuOpen} title="Menu" side="left" onClose={() => setMenuOpen(false)}>
        <nav aria-label="Menu" className="grid gap-7">
          <Link href="/products" onClick={close} className="btn btn-primary">Tutti i profumi <ArrowRight size={17} aria-hidden="true" /></Link>
          {groups.map((group) => <LinkGroup key={group.title} {...group} onNavigate={close} />)}
          <div>
            <p className="text-sm text-soft">Marchi</p>
            <div className="mt-2 flex flex-wrap gap-2">{brands.slice(0, 8).map((brand) => <Link key={brand.name} href={brandHref(brand.name)} onClick={close} className="chip">{brand.name}</Link>)}</div>
          </div>
          <div className="grid gap-3">
            {helpers.map(({ icon: Icon, label, detail, href }) => (
              <Link key={href} href={href} onClick={close} className="helper-link focus-ring">
                <Icon size={22} className="shrink-0 text-saffron" aria-hidden="true" />
                <span><span className="block font-serif text-2xl leading-tight">{label}</span><span className="mt-0.5 block text-sm text-cream/80">{detail}</span></span>
              </Link>
            ))}
          </div>
          <ul className="border-t border-line pt-3 font-semibold">
            <li><Link href="/track" onClick={close} className="flex min-h-12 items-center gap-3"><PackageSearch size={19} aria-hidden="true" /> Segui il tuo ordine</Link></li>
            <li><Link href="/wishlist" onClick={close} className="flex min-h-12 items-center gap-3"><Heart size={19} aria-hidden="true" /> Preferiti <WishlistCount /></Link></li>
            <li><Link href="/about" onClick={close} className="flex min-h-12 items-center gap-3"><MapPin size={19} aria-hidden="true" /> La boutique</Link></li>
          </ul>
        </nav>
      </SideSheet>
    </>
  );
}

function LinkGroup({ title, links, onNavigate }: { title: string; links: { label: string; href: string }[]; onNavigate: () => void }) {
  if (!links.length) return null;
  return (
    <div>
      <p className="text-sm text-soft">{title}</p>
      <ul className="mt-1">
        {links.map((link) => <li key={link.href}><Link href={link.href} onClick={onNavigate} className="focus-ring flex min-h-11 items-center font-serif text-2xl transition-colors hover:text-accent">{link.label}</Link></li>)}
      </ul>
    </div>
  );
}

function NavLink({ href, pathname, children }: { href: string; pathname: string; children: ReactNode }) {
  const active = pathname === href;
  return <Link href={href} aria-current={active ? 'page' : undefined} className={cn('focus-ring flex min-h-11 items-center px-4 transition-colors hover:text-accent', active && 'text-accent')}>{children}</Link>;
}

function WishlistCount() {
  const count = useCartStore((state) => state.wishlist.length);
  const mounted = useMounted();
  return mounted && count ? <span className="ml-auto text-sm font-normal text-soft">{count}</span> : null;
}

function HeaderActions({ onSearch }: { onSearch: () => void }) {
  const itemCount = useCartStore((state) => state.items.reduce((sum, item) => sum + item.quantity, 0));
  const wishlistCount = useCartStore((state) => state.wishlist.length);
  const openCartDrawer = useCartStore((state) => state.openCartDrawer);
  const mounted = useMounted();
  const badge = 'absolute -right-0.5 top-0 min-w-5 rounded-full px-1 text-center text-xs font-bold leading-5';

  return (
    <div className="-mr-3 flex shrink-0 items-center sm:gap-1">
      <button type="button" aria-label="Cerca un profumo" title="Cerca" className="icon-btn" onClick={onSearch}><Search size={20} /></button>
      <Link aria-label="Segui il tuo ordine" title="Segui il tuo ordine" className="icon-btn !hidden lg:!grid" href="/track"><PackageSearch size={20} /></Link>
      <Link aria-label="Preferiti" title="Preferiti" className="icon-btn relative !hidden sm:!grid" href="/wishlist">
        <Heart size={20} />{mounted && wishlistCount ? <span className={`${badge} bg-saffron text-ink`}>{wishlistCount}</span> : null}
      </Link>
      <button type="button" aria-label={mounted && itemCount ? `Carrello, ${itemCount} prodotti` : 'Carrello'} title="Carrello" className="icon-btn relative" onClick={openCartDrawer}>
        <ShoppingBag size={20} />{mounted && itemCount ? <span className={`${badge} bg-saffron text-ink`}>{itemCount}</span> : null}
      </button>
    </div>
  );
}
