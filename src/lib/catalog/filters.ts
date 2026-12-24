import { hasNoteId } from '../scent/families.ts';
import type { Product } from '@/types/catalog';

export const priceRanges = [
  { id: '0-40', label: 'Fino a 40 €', min: 0, max: 40 },
  { id: '40-50', label: '40 – 50 €', min: 40, max: 50 },
  { id: '50-60', label: '50 – 60 €', min: 50, max: 60 },
  { id: '60', label: 'Oltre 60 €', min: 60, max: Infinity }
];

export const intensities = ['Morbido', 'Intenso', 'Molto intenso'];

export const sorts = [
  { id: 'consigliati', label: 'Consigliati' },
  { id: 'nuovi', label: 'Nuovi arrivi' },
  { id: 'prezzo-su', label: 'Prezzo: dal più basso' },
  { id: 'prezzo-giu', label: 'Prezzo: dal più alto' }
];

export type CatalogFilters = { query: string; categories: string[]; brands: string[]; prices: string[]; intensities: string[]; notes: string[]; sort: string };

export const noFilters: CatalogFilters = { query: '', categories: [], brands: [], prices: [], intensities: [], notes: [], sort: 'consigliati' };

/** Le linee di uno stesso marchio ("Lattafa Pride", "Lattafa (Poise)") si cercano con il nome principale. */
export function mainBrand(brand: string): string {
  const name = brand.replace(/\s*\(.*\)\s*/g, '').trim();
  return /^lattafa\b/i.test(name) ? 'Lattafa' : name;
}

export function brandsByCount(products: Product[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  products.forEach((product) => counts.set(mainBrand(product.brand), (counts.get(mainBrand(product.brand)) ?? 0) + 1));
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'it'));
}

/** I profumi da mostrare per primi: disponibili, prima i più venduti e poi i nuovi arrivi. */
export const favour = (product: Product) => (product.tags.includes('bestseller') ? 2 : 0) + (product.tags.includes('nuovo') ? 1 : 0);
export function featuredProducts(products: Product[], limit: number): Product[] {
  return products.filter((product) => product.stock > 0).sort((a, b) => favour(b) - favour(a)).slice(0, limit);
}

const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ');

export function matchesSearch(product: Product, query: string): boolean {
  const text = plain([product.name, product.brand, product.shortDescription, ...product.notes.top, ...product.notes.heart, ...product.notes.base].join(' '));
  return plain(query).split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

const anyOrAll = (selected: string[], test: (value: string) => boolean) => !selected.length || selected.some(test);

export function filterProducts(products: Product[], filters: CatalogFilters): Product[] {
  const words = plain(filters.query).split(/\s+/).filter(Boolean);
  const inName = (product: Product) => words.length > 0 && words.every((word) => plain(`${product.name} ${product.brand}`).includes(word));
  const score = (product: Product) => (inName(product) ? 5 : 0) + (product.stock > 0 ? 10 : 0) + (product.tags.includes('bestseller') ? 2 : 0) + (product.tags.includes('nuovo') ? 1 : 0);
  return products
    .filter((product) =>
      matchesSearch(product, filters.query)
      && anyOrAll(filters.categories, (slug) => product.categories.includes(slug))
      && anyOrAll(filters.brands, (brand) => mainBrand(product.brand) === brand)
      // Tra le altre voci basta una; le note invece si sommano: chi sceglie rosa e oud li vuole insieme.
      && filters.notes.every((note) => hasNoteId(product, note))
      && anyOrAll(filters.intensities, (intensity) => product.intensity === intensity)
      && anyOrAll(filters.prices, (id) => { const range = priceRanges.find((entry) => entry.id === id); return Boolean(range && product.price >= range.min && product.price < range.max); }))
    .sort((a, b) => {
      if (filters.sort === 'prezzo-su') return a.price - b.price;
      if (filters.sort === 'prezzo-giu') return b.price - a.price;
      if (filters.sort === 'nuovi') return Number(b.tags.includes('nuovo')) - Number(a.tags.includes('nuovo')) || score(b) - score(a);
      return score(b) - score(a);
    });
}

const listParams = { categories: 'categoria', brands: 'marchio', prices: 'prezzo', intensities: 'intensita', notes: 'nota' } as const;

export function filtersFromParams(params: URLSearchParams): CatalogFilters {
  const sort = params.get('ordina') ?? '';
  return {
    query: params.get('q') ?? '',
    categories: params.getAll(listParams.categories),
    brands: params.getAll(listParams.brands),
    prices: params.getAll(listParams.prices),
    intensities: params.getAll(listParams.intensities),
    notes: params.getAll(listParams.notes),
    sort: sorts.some((entry) => entry.id === sort) ? sort : noFilters.sort
  };
}

export function paramsFromFilters(filters: CatalogFilters): string {
  const params = new URLSearchParams();
  if (filters.query.trim()) params.set('q', filters.query.trim());
  (Object.keys(listParams) as (keyof typeof listParams)[]).forEach((key) => filters[key].forEach((value) => params.append(listParams[key], value)));
  if (filters.sort !== noFilters.sort) params.set('ordina', filters.sort);
  return params.toString();
}
