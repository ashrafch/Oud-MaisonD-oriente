/** Lo sconto parte sempre dal prezzo pieno: applicarlo due volte non lo raddoppia, e con 0 si torna al prezzo di prima. */
export function discountedPrice(price: number, compareAt: number | null | undefined, percent: number): { price: number; compareAt: number | null } {
  const full = compareAt && compareAt > price ? compareAt : price;
  if (percent <= 0) return { price: full, compareAt: null };
  return { price: Math.max(0.01, Math.round(full * (100 - percent)) / 100), compareAt: full };
}
