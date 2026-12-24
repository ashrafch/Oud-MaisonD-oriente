import type { Product } from '@/types/catalog';
import type { IngredientId } from './ingredients.ts';

export type NoteFamily = { id: string; label: string; arabic: string; ingredient: IngredientId; match: RegExp; scent: string; glow: string };

// Le note con cui si sceglie davvero un profumo arabo, con il loro nome arabo.
// `scent` dice com'è, `glow` è la luce che prende il palco quando la si sceglie.
// Il confronto è sul nome della nota e non sull'immagine: "cotone" ha l'immagine del muschio ma non è muschio.
export const noteFamilies: NoteFamily[] = [
  { id: 'oud', label: 'Oud', arabic: 'عود', ingredient: 'oud', match: /\boud\b/i, scent: 'Legno resinoso e scuro, quasi di cuoio.', glow: '#7d4a20' },
  { id: 'ambra', label: 'Ambra', arabic: 'عنبر', ingredient: 'amber', match: /\bambr/i, scent: 'Calda e resinosa, con un fondo dolce.', glow: '#a55c14' },
  { id: 'vaniglia', label: 'Vaniglia', arabic: 'فانيليا', ingredient: 'vanilla', match: /vanigli/i, scent: 'Morbida e cremosa, tra il dolce e il legnoso.', glow: '#8d6a34' },
  { id: 'rosa', label: 'Rosa', arabic: 'ورد', ingredient: 'rose', match: /(?<!pepe )\bros[ae]\b/i, scent: 'Fresca e vellutata, appena speziata.', glow: '#97304a' },
  { id: 'zafferano', label: 'Zafferano', arabic: 'زعفران', ingredient: 'saffron', match: /zafferano/i, scent: 'Secco e speziato, con un tocco di cuoio.', glow: '#a83612' },
  { id: 'muschio', label: 'Muschio', arabic: 'مسك', ingredient: 'cotton', match: /muschio(?! di quercia)/i, scent: 'Pulito e soffice, vicino alla pelle.', glow: '#7b6858' },
  { id: 'sandalo', label: 'Sandalo', arabic: 'صندل', ingredient: 'sandalwood', match: /sandalo/i, scent: 'Legno chiaro, cremoso, quasi lattiginoso.', glow: '#8f5e33' },
  { id: 'gelsomino', label: 'Gelsomino', arabic: 'ياسمين', ingredient: 'jasmine', match: /gelsomino/i, scent: 'Bianco e pieno, leggermente fruttato.', glow: '#7b6a3a' },
  { id: 'cannella', label: 'Cannella', arabic: 'قرفة', ingredient: 'cinnamon', match: /cannella/i, scent: 'Spezia calda, dolce e pungente insieme.', glow: '#94401b' },
  { id: 'patchouli', label: 'Patchouli', arabic: 'باتشولي', ingredient: 'patchouli', match: /patchouli/i, scent: 'Terra umida, foglie e un’ombra di cacao.', glow: '#50602b' },
  { id: 'bergamotto', label: 'Bergamotto', arabic: 'برغموت', ingredient: 'bergamot', match: /bergamotto/i, scent: 'Agrume luminoso, con una punta amara.', glow: '#5f6726' },
  { id: 'cardamomo', label: 'Cardamomo', arabic: 'هيل', ingredient: 'cardamom', match: /cardamomo/i, scent: 'Spezia fresca e verde, leggermente canforata.', glow: '#566d3a' },
  { id: 'cuoio', label: 'Cuoio', arabic: 'جلد', ingredient: 'leather', match: /cuoio/i, scent: 'Secco, affumicato, deciso.', glow: '#6f3f24' },
  { id: 'caffe', label: 'Caffè', arabic: 'قهوة', ingredient: 'coffee', match: /caff/i, scent: 'Tostato, amaro e goloso.', glow: '#6a3d22' },
  { id: 'datteri', label: 'Datteri', arabic: 'تمر', ingredient: 'date', match: /datter/i, scent: 'Frutto maturo, denso come caramello.', glow: '#83361b' },
  { id: 'incenso', label: 'Incenso', arabic: 'بخور', ingredient: 'incense', match: /incenso/i, scent: 'Fumo sottile e resina, con un’eco di agrumi.', glow: '#7f6544' }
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

/** Le note che nei profumi del negozio si trovano più spesso insieme a questa. */
export function companionNotes(family: NoteFamily, among: NoteFamily[], products: Product[], limit = 3) {
  const own = products.filter((product) => hasNote(product, family));
  return among
    .filter(({ id }) => id !== family.id)
    .map((other) => ({ id: other.id, label: other.label, count: own.filter((product) => hasNote(product, other)).length }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
