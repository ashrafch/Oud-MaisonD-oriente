import assert from 'node:assert/strict';
import test from 'node:test';
import { availableNotes, hasNoteId, noteFamilies } from '../src/lib/scent/families.ts';
import { matchQuiz, similarProducts } from '../src/lib/scent/match.ts';
import { filterProducts, noFilters } from '../src/lib/catalog/filters.ts';

const product = (id, notes, extra = {}) => ({
  id, slug: id, name: id, brand: 'Prova', price: 50, category: 'oud', categories: ['oud'], image: '', stock: 3, intensity: 'Intenso',
  duration: '8-10 ore', gender: 'unisex', tags: [], shortDescription: '', notes: { top: [], heart: [], base: [], ...notes }, ...extra
});

test('il pepe rosa non è una rosa e il muschio di quercia non è muschio', () => {
  const spicy = product('a', { top: ['Pepe rosa'], base: ['Muschio di quercia'] });
  assert.equal(hasNoteId(spicy, 'rosa'), false);
  assert.equal(hasNoteId(spicy, 'muschio'), false);
  assert.equal(hasNoteId(product('b', { heart: ['Rosa damascena'], base: ['Muschio bianco'] }), 'rosa'), true);
});

test('le note scelte nel catalogo si sommano', () => {
  const both = product('both', { heart: ['Rosa'], base: ['Oud'] });
  const one = product('one', { base: ['Oud'] });
  assert.deepEqual(filterProducts([both, one], { ...noFilters, notes: ['rosa', 'oud'] }).map(({ id }) => id), ['both']);
  assert.equal(availableNotes([both, one], 2).length, 1);
});

test('ogni nota esplorabile ha un nome arabo e un indirizzo unico', () => {
  assert.equal(new Set(noteFamilies.map(({ id }) => id)).size, noteFamilies.length);
  noteFamilies.forEach(({ arabic }) => assert.match(arabic, /^[\u0600-\u06ff ]+$/));
});

test('la guida non propone mai un genere diverso da quello chiesto se c’è alternativa', () => {
  const results = matchQuiz([
    product('lui', { base: ['Vaniglia', 'Fava tonka'] }, { gender: 'uomo', categories: ['uomo'] }),
    product('lei', { base: ['Oud'] }, { gender: 'donna', categories: ['donna'] }),
    product('tutti', { base: ['Vaniglia'] }),
    product('finito', { base: ['Vaniglia'] }, { gender: 'donna', categories: ['donna'], stock: 0 })
  ], { gender: 'donna', taste: 'dolci', intensity: 'Intenso', moment: 'sera' });
  assert.equal(results.at(-1).product.id, 'lui');
  assert.ok(!results.some(({ product: { id } }) => id === 'finito'));
  assert.ok(results.find(({ product: { id } }) => id === 'tutti').reasons.some((reason) => reason.includes('vaniglia')));
});

test('i profumi simili dicono quali note hanno in comune', () => {
  const base = product('base', { heart: ['Rosa'], base: ['Oud', 'Ambra'] });
  const [first] = similarProducts(base, [base, product('lontano', { top: ['Limone'] }), product('vicino', { heart: ['Rosa damascena'], base: ['Ambra'] })]);
  assert.equal(first.product.id, 'vicino');
  assert.deepEqual(first.shared, ['Rosa damascena', 'Ambra']);
});

test('chi cerca un nome trova prima quel profumo, poi chi ha solo la nota', () => {
  const byNote = product('rosa-nota', { heart: ['Oud'] }, { name: 'Altro', tags: ['bestseller'] });
  const byName = product('oud-nome', {}, { name: 'Oud Royal' });
  assert.deepEqual(filterProducts([byNote, byName], { ...noFilters, query: 'oud' }).map(({ id }) => id), ['oud-nome', 'rosa-nota']);
});
