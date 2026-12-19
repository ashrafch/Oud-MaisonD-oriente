import assert from 'node:assert/strict';
import test from 'node:test';
import { getOrderStage, isOpenStage, nextStep, settableStages, stateForStage, stepsFor } from '../src/lib/orders/workflow.ts';
import { filtersFromParams, mainBrand, noFilters, paramsFromFilters } from '../src/lib/catalog/filters.ts';

test('ogni fase impostata si rilegge uguale', () => {
  for (const delivery of ['shipping', 'pickup']) for (const stage of settableStages) {
    const state = { ...stateForStage(stage, true, delivery), paymentStatus: 'paid' };
    assert.equal(getOrderStage(state), stage, `${delivery}/${stage}`);
  }
});

test('il passo successivo porta fino alla consegna', () => {
  for (const delivery of ['shipping', 'pickup']) {
    const visited = [];
    for (let step = nextStep('payment', delivery); step; step = nextStep(step.stage, delivery)) visited.push(step.stage);
    assert.deepEqual(visited, stepsFor(delivery));
  }
});

test('un ordine rimborsato o annullato è chiuso', () => {
  assert.equal(getOrderStage({ status: 'delivered', paymentStatus: 'refunded' }), 'refunded');
  assert.equal(isOpenStage(getOrderStage({ status: 'cancelled' })), false);
});

test('i filtri del catalogo sopravvivono al passaggio nell’indirizzo', () => {
  const filters = { ...noFilters, query: 'vaniglia', brands: ['Lattafa', 'Maison Asrar'], prices: ['40-50'], sort: 'prezzo-su' };
  assert.deepEqual(filtersFromParams(new URLSearchParams(paramsFromFilters(filters))), filters);
  assert.equal(paramsFromFilters(noFilters), '');
  assert.equal(mainBrand('Lattafa (Poise)'), 'Lattafa');
});
