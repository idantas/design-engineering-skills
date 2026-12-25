import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPremises, PremiseError } from '../../skills/product-pricing/premises.mjs';
import { example } from './helpers.mjs';

const fails = (raw, path) => assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === path);

test('unwraps values and merges scenarios', () => {
  const p = loadPremises(example());
  assert.equal(p.base.plans[0].price, 50);
  assert.equal(p.base.plans[0].id, 'solo');
  assert.equal(p.scenarios.pessimista.churn_monthly, 0.15);
  assert.equal(p.scenarios.provavel.churn_monthly, 0.1);
  assert.equal(p.scenarios.pessimista.acquisition.cac, 100);
  assert.equal(p.scenarios.provavel.new_customers_per_month, 10);
  assert.ok(p.sources.some(s => s.path === 'costs.variable_per_unit' && s.src === 'medido'));
});

test('missing src names the field', () => {
  const bad = example(); delete bad.acquisition.cac.src; fails(bad, 'acquisition.cac');
});

test('unknown src names the field', () => {
  const bad = example(); bad.acquisition.cac.src = 'guess'; fails(bad, 'acquisition.cac');
});

test('non-number v names the field', () => {
  const bad = example(); bad.acquisition.cac.v = '100'; fails(bad, 'acquisition.cac');
});

test('plan shares must sum to 1', () => {
  const bad = example();
  bad.plans = [
    { ...bad.plans[0], id: 'a', share: { v: 0.5, src: 'estimado' } },
    { ...bad.plans[0], id: 'b', share: { v: 0.3, src: 'estimado' } },
  ];
  fails(bad, 'plans');
});

test('each scenario needs new_customers_per_month', () => {
  const bad = example(); delete bad.scenarios.otimista.new_customers_per_month;
  fails(bad, 'scenarios.otimista.new_customers_per_month');
});
