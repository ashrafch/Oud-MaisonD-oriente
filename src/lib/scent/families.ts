import type { Product } from '@/types/catalog';
import type { IngredientId } from './ingredients.ts';

export type NoteFamily = { id: string; label: string; arabic: string; ingredient: IngredientId; match: RegExp };

// Le note con cui si sceglie davvero un profumo arabo, con il loro nome arabo.
// Il confronto è sul nome della nota e non sull'immagine: "cotone" ha l'immagine del muschio ma non è muschio.
export const noteFamilies: NoteFamily[] = [
  { id: 'oud', label: 'Oud', arabic: 'عود', ingredient: 'oud', match: /\boud\b/i },
  { id: 'ambra', label: 'Ambra', arabic: 'عنبر', ingredient: 'amber', match: /\bambr/i },
  { id: 'vaniglia', label: 'Vaniglia', arabic: 'فانيليا', ingredient: 'vanilla', match: /vanigli/i },
  { id: 'rosa', label: 'Rosa', arabic: 'ورد', ingredient: 'rose', match: /(?<!pepe )\bros[ae]\b/i },
  { id: 'zafferano', label: 'Zafferano', arabic: 'زعفران', ingredient: 'saffron', match: /zafferano/i },
  { id: 'muschio', label: 'Muschio', arabic: 'مسك', ingredient: 'cotton', match: /muschio(?! di quercia)/i },
  { id: 'sandalo', label: 'Sandalo', arabic: 'صندل', ingredient: 'sandalwood', match: /sandalo/i },
  { id: 'gelsomino', label: 'Gelsomino', arabic: 'ياسمين', ingredient: 'jasmine', match: /gelsomino/i },
  { id: 'cannella', label: 'Cannella', arabic: 'قرفة', ingredient: 'cinnamon', match: /cannella/i },
  { id: 'patchouli', label: 'Patchouli', arabic: 'باتشولي', ingredient: 'patchouli', match: /patchouli/i },
  { id: 'bergamotto', label: 'Bergamotto', arabic: 'برغموت', ingredient: 'bergamot', match: /bergamotto/i },
  { id: 'cardamomo', label: 'Cardamomo', arabic: 'هيل', ingredient: 'cardamom', match: /cardamomo/i },
  { id: 'cuoio', label: 'Cuoio', arabic: 'جلد', ingredient: 'leather', match: /cuoio/i },
  { id: 'caffe', label: 'Caffè', arabic: 'قهوة', ingredient: 'coffee', match: /caff/i },
  { id: 'datteri', label: 'Datteri', arabic: 'تمر', ingredient: 'date', match: /datter/i },
  { id: 'incenso', label: 'Incenso', arabic: 'بخور', ingredient: 'incense', match: /incenso/i }
];

export const hasNote = (product: Product, family: NoteFamily) =>
  [...product.notes.top, ...product.notes.heart, ...product.notes.base].some((note) => family.match.test(note));

export const hasNoteId = (product: Product, id: string) => {
  const family = noteFamilies.find((entry) => entry.id === id);
  return Boolean(family && hasNote(product, family));
};

/** Solo le note che hanno almeno `minimum` profumi: una nota con un solo risultato non aiuta a scegliere. */
export function availableNotes(products: Product[], minimum = 3) {
  return noteFamilies
    .map((family) => ({ family, products: products.filter((product) => hasNote(product, family)) }))
    .filter((entry) => entry.products.length >= minimum);
}
