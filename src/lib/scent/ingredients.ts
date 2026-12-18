import type { Product } from '@/types/catalog';

export const ingredientIds = [
  'rose', 'petal', 'jasmine', 'orange-blossom', 'orchid', 'violet', 'lavender', 'tuberose',
  'vanilla', 'cinnamon', 'anise', 'saffron', 'nutmeg', 'cardamom', 'black-pepper', 'pink-pepper',
  'orange', 'lemon', 'grapefruit', 'bergamot', 'apple', 'peach', 'pineapple', 'coconut',
  'berries', 'lychee', 'almond', 'date', 'caramel', 'chocolate', 'coffee', 'honey',
  'oud', 'sandalwood', 'cedar', 'amber', 'tobacco', 'patchouli', 'mint', 'incense',
  'cotton', 'oakmoss', 'ginger', 'leather', 'cream', 'tonka', 'praline', 'clove'
] as const;

export type IngredientId = (typeof ingredientIds)[number];
export type NoteLayer = keyof Product['notes'];
export type ScentNote = { name: string; layer: NoteLayer; ingredient: IngredientId | null };

// L'ordine conta: le voci composte precedono quelle generiche che le contengono
// ("fiori d'arancio" prima di "arancia", "legno d'ambra" prima di "legno").
const rules: [RegExp, IngredientId][] = [
  [/fior[ei] d.arancio|neroli|petitgrain|magnolia/, 'orange-blossom'],
  [/pepe rosa|pimento/, 'pink-pepper'],
  [/pepe/, 'black-pepper'],
  [/noce moscata/, 'nutmeg'],
  [/garofano/, 'clove'],
  [/fragola|lampone|ribes|\bmore\b|frutti rossi|ciliegia|ginepro/, 'berries'],
  [/muschio di quercia/, 'oakmoss'],
  [/cashm|muschio|cotone|cipriat/, 'cotton'],
  [/legno d.ambra|legno ambrato|ambr|labdano|orcanox|resin/, 'amber'],
  [/\boud\b/, 'oud'],
  [/sandalo|palo santo/, 'sandalwood'],
  [/cedro|legn|cipriolo|vetiver/, 'cedar'],
  [/incenso|mirra|benzoino|elemi/, 'incense'],
  [/tabacco/, 'tobacco'],
  [/patchouli/, 'patchouli'],
  [/menta|basilico|rosmarino/, 'mint'],
  [/zenzero|curcuma/, 'ginger'],
  [/cuoio|camoscio/, 'leather'],
  [/tonka/, 'tonka'],
  [/pralin|toffee|gourmand/, 'praline'],
  [/cioccolato|cacao/, 'chocolate'],
  [/caff/, 'coffee'],
  [/miele/, 'honey'],
  [/caramell|br.l.e|acero|zucchero/, 'caramel'],
  [/cocco/, 'coconut'],
  [/latte|panna|burro|mering/, 'cream'],
  [/vanigli/, 'vanilla'],
  [/datter/, 'date'],
  [/mandorl/, 'almond'],
  [/cannella|spezie/, 'cinnamon'],
  [/anice|liquirizia/, 'anise'],
  [/zafferano/, 'saffron'],
  [/cardamomo|cumino/, 'cardamom'],
  [/lavanda|salvia/, 'lavender'],
  [/gelsomino|fiori bianchi|mughetto|ylang/, 'jasmine'],
  [/tuberosa|gardenia/, 'tuberose'],
  [/orchidea|eliotropio|ciclamino|passione/, 'orchid'],
  [/violetta|iris/, 'violet'],
  [/\bros[ae]\b|geranio|floreal/, 'rose'],
  [/bergamotto|\blime\b/, 'bergamot'],
  [/pompelmo/, 'grapefruit'],
  [/limone/, 'lemon'],
  [/aranci|mandarino|agrumi|candita/, 'orange'],
  [/ananas|tropicali/, 'pineapple'],
  [/pesca|albicocca|mango|prugna|osmanto/, 'peach'],
  [/litchi/, 'lychee'],
  [/\bmela\b|\bpera\b/, 'apple']
];

// Una nota senza corrispondenza resta solo testo: mai mostrare un ingrediente sbagliato.
export function ingredientForNote(note: string): IngredientId | null {
  const text = note.toLowerCase();
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

export function scentNotes(notes: Product['notes']): ScentNote[] {
  return (['top', 'heart', 'base'] as const).flatMap(layer =>
    notes[layer].map(name => ({ name, layer, ingredient: ingredientForNote(name) }))
  );
}

export function uniqueIngredients(notes: ScentNote[]): IngredientId[] {
  return [...new Set(notes.flatMap(note => (note.ingredient ? [note.ingredient] : [])))];
}

export const ingredientSrc = (id: IngredientId) => `/scent/notes/${id}.webp`;
