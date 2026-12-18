import type { Product } from '@/types/catalog';
import { scentNotes, type ScentNote } from './ingredients';

export const HERO_FRAME_COUNT = 36;
const HERO_LIMIT = 6;

// Flaconi con una rotazione già prodotta in /public/scent/bottles/<slug>.
// `mood` colora la luce dietro al flacone.
const heroBottles: Record<string, { family: string; mood: string }> = {
  'lattafa-khamrah': { family: 'Speziato', mood: '#c8742a' },
  'lattafa-badee-al-oud-noble-blush': { family: 'Floreale', mood: '#d98a8a' },
  'barakkat-rouge-540': { family: 'Ambrato', mood: '#d9a441' },
  'lattafa-asad-elixir': { family: 'Legnoso', mood: '#8a6a55' },
  'lattafa-eclaire': { family: 'Gourmand', mood: '#e0a35c' },
  'lattafa-badee-al-oud-honor-glory': { family: 'Fruttato', mood: '#e6cf9a' }
};

export type HeroScent = Pick<Product, 'id' | 'slug' | 'name' | 'brand' | 'price' | 'shortDescription'> & {
  family: string;
  mood: string;
  notes: ScentNote[];
};

/** Un solo profumo disponibile per famiglia olfattiva: un assaggio del catalogo, non il catalogo. */
export function selectHeroScents(products: Product[]): HeroScent[] {
  const bySlug = new Map(products.map(product => [product.slug, product]));
  const families = new Set<string>();
  return Object.entries(heroBottles).flatMap(([slug, { family, mood }]) => {
    const product = bySlug.get(slug);
    if (!product || product.stock <= 0 || families.has(family) || families.size >= HERO_LIMIT) return [];
    families.add(family);
    const { id, name, brand, price, shortDescription } = product;
    return [{ id, slug, name, brand, price, shortDescription, family, mood, notes: scentNotes(product.notes) }];
  });
}

export const hasTurntable = (slug: string) => slug in heroBottles;
export const scentMood = (slug: string) => heroBottles[slug]?.mood ?? '#c98a4a';
export const bottlePoster = (slug: string) => `/scent/bottles/${slug}/poster.webp`;
export const bottleSheet = (slug: string) => `/scent/bottles/${slug}/turn.webp`;
