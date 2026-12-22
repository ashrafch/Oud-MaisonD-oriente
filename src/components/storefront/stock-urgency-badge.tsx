import type { Product } from '@/types/catalog';

export function StockUrgencyBadge({ product }: { product: Product }) {
  const label = product.stock <= 0 ? 'Esaurito'
    : product.stock <= 5 ? (product.stock === 1 ? 'Ultimo pezzo' : `Ultimi ${product.stock} pezzi`)
      : product.tags.includes('nuovo') ? 'Nuovo arrivo'
        : product.tags.includes('bestseller') ? 'Tra i più amati' : null;
  return label ? <span className="rounded-full border border-line px-3 py-1 text-sm font-semibold">{label}</span> : null;
}
