'use client';

import { useEffect, useState } from 'react';
import { useCartStore } from '@/lib/cart/store';
import type { Coupon } from '@/lib/supabase/coupons';

const checks = new Map<string, Promise<Coupon | null>>();

export function checkCoupon(rawCode: string): Promise<Coupon | null> {
  const code = rawCode.trim().toUpperCase();
  const known = checks.get(code);
  if (known) return known;
  const check = fetch(`/api/coupons?code=${encodeURIComponent(code)}`)
    .then(async (response) => {
      if (!response.ok) throw new Error('Verifica del codice non riuscita');
      return ((await response.json()) as { coupon: Coupon | null }).coupon;
    });
  checks.set(code, check);
  check.catch(() => checks.delete(code));
  return check;
}

/** Il codice nel carrello, se è ancora valido. */
export function useActiveCoupons(): Coupon[] {
  const couponCode = useCartStore((state) => state.couponCode);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    let isCurrent = true;
    if (!couponCode) { setCoupons([]); return; }
    // In caso di errore: meglio nessuno sconto che uno mostrato e poi non applicato dal server.
    checkCoupon(couponCode).catch(() => null).then((coupon) => { if (isCurrent) setCoupons(coupon ? [coupon] : []); });
    return () => { isCurrent = false; };
  }, [couponCode]);

  return coupons;
}
