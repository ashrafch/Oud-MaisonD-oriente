'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SideSheet } from '@/components/ui/side-sheet';
import { useCartStore } from '@/lib/cart/store';
import type { Product } from '@/types/catalog';
import { CartLine, CouponField, FreeShippingBar, StockNotice, TotalsList, useCart } from './cart-summary';

export function CartDrawer({ initialProducts = [] }: { initialProducts?: Product[] }) {
  const isOpen = useCartStore((state) => state.isCartDrawerOpen);
  const close = useCartStore((state) => state.closeCartDrawer);
  const syncProducts = useCartStore((state) => state.syncProducts);
  const pathname = usePathname();
  const { lines, totals, shipping } = useCart(initialProducts);

  useEffect(() => { if (initialProducts.length) syncProducts(initialProducts); }, [initialProducts, syncProducts]);
  useEffect(() => { close(); }, [pathname, close]);

  return (
    <SideSheet
      open={isOpen}
      title="Il tuo carrello"
      onClose={close}
      footer={lines.length ? (
        <div className="grid gap-3">
          <StockNotice lines={lines} />
          <FreeShippingBar totals={totals} threshold={shipping.freeThreshold} />
          <CouponField />
          <TotalsList totals={totals} />
          <Link className="btn btn-primary" href="/checkout" onClick={close}>Vai al pagamento</Link>
          <Link className="btn btn-ghost !min-h-11" href="/cart" onClick={close}>Vedi il carrello</Link>
        </div>
      ) : undefined}
    >
      {lines.length ? (
        <ul className="-mt-4 divide-y divide-ink/10">{lines.map(({ item, product }) => <CartLine key={product.id} item={item} product={product} onNavigate={close} />)}</ul>
      ) : (
        <div className="grid h-full content-center justify-items-center gap-3 text-center">
          <p className="font-serif text-3xl">Ancora vuoto</p>
          <p className="max-w-64 text-ink/75">Scegli un profumo e lo ritrovi qui.</p>
          <Link href="/products" className="btn btn-primary mt-2" onClick={close}>Scopri i profumi</Link>
        </div>
      )}
    </SideSheet>
  );
}
