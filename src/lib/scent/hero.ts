import type { Product } from '@/types/catalog';
import { scentNotes, type ScentNote } from './ingredients';

const HERO_LIMIT = 6;

// Flaconi con una rotazione già prodotta in /public/scent/bottles/<slug>.
// `mood` colora la luce dietro al flacone, `nozzle` è il bordo del tappo da cui parte lo spruzzo (frazioni del riquadro).
const heroBottles: Record<string, { family: string; mood: string; nozzle: [number, number] }> = {
  'lattafa-khamrah': { family: 'Speziato', mood: '#c8742a', nozzle: [0.93, 0.13] },
  'lattafa-badee-al-oud-noble-blush': { family: 'Floreale', mood: '#d98a8a', nozzle: [0.75, 0.08] },
  'barakkat-rouge-540': { family: 'Ambrato', mood: '#d9a441', nozzle: [0.72, 0.19] },
  'lattafa-asad-elixir': { family: 'Legnoso', mood: '#8a6a55', nozzle: [0.82, 0.09] },
  'lattafa-eclaire': { family: 'Gourmand', mood: '#e0a35c', nozzle: [0.7, 0.09] },
  'lattafa-badee-al-oud-honor-glory': { family: 'Fruttato', mood: '#e6cf9a', nozzle: [0.75, 0.08] }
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
export const bottleNozzle = (slug: string) => heroBottles[slug]?.nozzle;
export const bottlePoster = (slug: string) => `/scent/bottles/${slug}/poster.webp`;
export const bottleTurn = (slug: string) => `/scent/bottles/${slug}/turn.mp4`;
