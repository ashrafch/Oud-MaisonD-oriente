import assert from 'node:assert/strict';
import test from 'node:test';
import { toCsv } from '../src/lib/admin/csv.ts';
import { discountedPrice } from '../src/lib/admin/discount.ts';

test('lo sconto parte dal prezzo pieno e si annulla senza perdite', () => {
  const once = discountedPrice(44.99, null, 20);
  assert.deepEqual(once, { price: 35.99, compareAt: 44.99 });
  assert.deepEqual(discountedPrice(once.price, once.compareAt, 20), once);
  assert.deepEqual(discountedPrice(once.price, once.compareAt, 0), { price: 44.99, compareAt: null });
});

test('il file per Excel regge virgolette, accenti e formule', () => {
  assert.equal(toCsv([['Città', 'Totale'], ['=SOMMA(A1)', 12.5], ['dice "ciao"; ok', null]]), '\uFEFFCittà;Totale\r\n\'=SOMMA(A1);12,5\r\n"dice ""ciao""; ok";');
});
