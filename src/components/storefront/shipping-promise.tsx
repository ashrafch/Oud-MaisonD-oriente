'use client';

import { formatPrice } from '@/lib/cart/store';
import { useShippingConfig } from '@/lib/cart/use-shipping-config';

/** Costo e soglia scelti nel pannello: mai scritti a mano nelle pagine. */
export function ShippingPromise() {
  const { baseCost, freeThreshold } = useShippingConfig();
  return <span>Spedizione {formatPrice(baseCost)}{freeThreshold > 0 ? `, gratuita da ${formatPrice(freeThreshold)}` : ''}</span>;
}
