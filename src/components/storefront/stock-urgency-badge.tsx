import type { Product } from '@/types/catalog';

export function StockUrgencyBadge({ product }: { product: Product }) {
  if (product.stock <= 0) return <span className="rounded-full bg-oud/10 px-3 py-1 text-xs font-semibold text-oud">Esaurito</span>;
  if (product.stock <= 5) return <span className="rounded-full bg-saffron/18 px-3 py-1 text-xs font-semibold text-bark">{product.stock === 1 ? 'Ultimo pezzo' : `Ultimi ${product.stock} pezzi`}</span>;
  if (product.tags.includes('nuovo')) return <span className="rounded-full bg-sage/12 px-3 py-1 text-xs font-semibold text-sage">Nuovo arrivo</span>;
  if (product.tags.includes('bestseller')) return <span className="rounded-full bg-oud px-3 py-1 text-xs font-semibold text-white">Bestseller</span>;
  return <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-oud">{product.intensity}</span>;
}
