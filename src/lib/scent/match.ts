import type { Product } from '@/types/catalog';
import { scentNotes, uniqueIngredients, type IngredientId } from './ingredients.ts';

export type Taste = 'legni' | 'dolci' | 'fiori' | 'freschi' | 'spezie';
export type QuizAnswers = { gender?: 'donna' | 'uomo' | 'unisex'; taste?: Taste; intensity?: string; moment?: 'giorno' | 'sera' | 'sempre' };
export type QuizMatch = { product: Product; reasons: string[] };

const tasteOf: Record<Taste, IngredientId[]> = {
  legni: ['oud', 'sandalwood', 'cedar', 'patchouli', 'leather', 'tobacco', 'oakmoss', 'incense'],
  dolci: ['vanilla', 'caramel', 'chocolate', 'praline', 'honey', 'tonka', 'coffee', 'date', 'cream', 'almond', 'coconut'],
  fiori: ['rose', 'petal', 'jasmine', 'orange-blossom', 'orchid', 'violet', 'lavender', 'tuberose'],
  freschi: ['orange', 'lemon', 'grapefruit', 'bergamot', 'apple', 'pineapple', 'mint', 'ginger', 'lychee', 'peach', 'berries'],
  spezie: ['cinnamon', 'anise', 'saffron', 'nutmeg', 'cardamom', 'black-pepper', 'pink-pepper', 'clove']
};
const strength: Record<string, number> = { Morbido: 1, Intenso: 2, 'Molto intenso': 3 };
export const isWearable = (product: Product) => product.stock > 0 && !product.categories.includes('casa') && !product.categories.includes('set-regalo');
const lower = (names: string[]) => [...new Set(names)].slice(0, 3).map((name) => name.toLowerCase()).join(', ');

/** Tre proposte in ordine di affinità, ognuna con i motivi letti dalla sua scheda. */
export function matchQuiz(products: Product[], answers: QuizAnswers): QuizMatch[] {
  return products.filter(isWearable).map((product) => {
    const reasons: string[] = [];
    let score = product.tags.includes('bestseller') ? 0.3 : 0;

    if (answers.gender) {
      const forAll = product.gender === 'unisex' || product.categories.includes('unisex');
      if (answers.gender !== 'unisex' && (product.categories.includes(answers.gender) || product.gender === answers.gender)) { score += 3; reasons.push(answers.gender === 'donna' ? 'È una fragranza da donna' : 'È una fragranza da uomo'); }
      else if (forAll) { score += answers.gender === 'unisex' ? 3 : 1.8; reasons.push('Sta bene a tutti'); }
      // Un profumo dell'altro genere non va mai proposto a chi ha scelto: pesa più di ogni altra affinità.
      else score -= answers.gender === 'unisex' ? 0 : 6;
    }
    if (answers.taste) {
      const wanted = tasteOf[answers.taste];
      const notes = scentNotes(product.notes);
      const found = notes.filter((note) => note.ingredient && wanted.includes(note.ingredient));
      score += Math.min(4, found.length * 1.1 + (notes.length ? (found.length / notes.length) * 2 : 0));
      if (found.length) reasons.push(`Ha note di ${lower(found.map((note) => note.name))}`);
    }
    if (answers.intensity) {
      const distance = Math.abs((strength[answers.intensity] ?? 2) - (strength[product.intensity] ?? 2));
      score += [2, 0.8, 0][distance];
      if (!distance) reasons.push(`Intensità: ${product.intensity.toLowerCase()}`);
    }
    if (answers.moment === 'giorno') score += { 1: 1.2, 2: 0.8, 3: 0 }[strength[product.intensity] ?? 2] ?? 0;
    if (answers.moment === 'sera') score += { 1: 0, 2: 0.8, 3: 1.2 }[strength[product.intensity] ?? 2] ?? 0;
    return { product, reasons, score };
  }).sort((a, b) => b.score - a.score).slice(0, 3).map(({ product, reasons }) => ({ product, reasons }));
}

/** Profumi vicini a quello aperto: contano gli ingredienti in comune, poi il genere e l'intensità. */
export function similarProducts(product: Product, products: Product[], limit = 4): { product: Product; shared: string[] }[] {
  const mine = new Set(uniqueIngredients(scentNotes(product.notes)));
  return products
    .filter((item) => item.id !== product.id && item.stock > 0)
    .map((item) => {
      const common = scentNotes(item.notes).filter((note) => note.ingredient && mine.has(note.ingredient));
      const shared = [...new Map(common.map((note) => [note.ingredient, note.name])).values()];
      const union = new Set([...mine, ...uniqueIngredients(scentNotes(item.notes))]).size || 1;
      const score = (shared.length / union) * 5
        + (item.gender === product.gender ? 1 : item.gender === 'unisex' || product.gender === 'unisex' ? 0.5 : -1)
        + (item.intensity === product.intensity ? 0.5 : 0)
        + (item.category === product.category ? 0.6 : 0)
        - (item.categories.includes('casa') === product.categories.includes('casa') ? 0 : 3);
      return { product: item, shared, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product: item, shared }) => ({ product: item, shared }));
}
