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

test('missing required number names the field', () => {
  const bad = example(); delete bad.costs.tax_pct; fails(bad, 'costs.tax_pct');
});

test('missing plan price names the field', () => {
  const bad = example(); delete bad.plans[0].price; fails(bad, 'plans[0].price');
});

test('founder spots need a founder price', () => {
  const bad = example(); bad.acquisition.founder_spots = { v: 5, src: 'estimado' }; delete bad.acquisition.founder_price;
  fails(bad, 'acquisition.founder_price');
});

test('bare number at a premise position is rejected', () => {
  const bad = example(); bad.acquisition.cac = 100; fails(bad, 'acquisition.cac');
});

test('numeric string at a premise position is rejected', () => {
  const bad = example(); bad.costs.fixed_monthly = '200'; fails(bad, 'costs.fixed_monthly');
});

test('unknown plan model is rejected', () => {
  const bad = example(); bad.plans[0].model = 'one-time'; fails(bad, 'plans[0].model');
});

test('one-time plan needs its update window', () => {
  const bad = example(); bad.plans[0].model = 'one_time'; fails(bad, 'plans[0].update_window_months');
});

test('plans overridden in a scenario must still sum to 1', () => {
  const bad = example();
  bad.scenarios.provavel.plans = [{ ...bad.plans[0], share: { v: 0.3, src: 'estimado' } }];
  fails(bad, 'scenarios.provavel.plans');
});

test('at most three scenarios', () => {
  const bad = example(); bad.scenarios.atual = { new_customers_per_month: { v: 1, src: 'estimado' } };
  fails(bad, 'scenarios');
});

test('update window may be a plain number (a product decision, not an estimate)', () => {
  const raw = example();
  raw.plans[0] = { ...raw.plans[0], model: 'one_time', update_window_months: 12 };
  assert.equal(loadPremises(raw).base.plans[0].update_window_months, 12);
});

test('currency symbols become ISO codes', () => {
  for (const [given, code] of [['R$', 'BRL'], ['US$', 'USD'], ['€', 'EUR'], ['usd', 'USD'], ['BRL', 'BRL']]) {
    const raw = example(); raw.currency = given;
    assert.equal(loadPremises(raw).currency, code, given);
  }
});

test('missing currency defaults to BRL', () => {
  const raw = example(); delete raw.currency;
  assert.equal(loadPremises(raw).currency, 'BRL');
});

test('unknown currency names the field', () => {
  const raw = example(); raw.currency = 'reais'; fails(raw, 'currency');
});

test('a bare $ is ambiguous and names the field', () => {
  const raw = example(); raw.currency = '$'; fails(raw, 'currency');
});

test('goal and owner are both optional', () => {
  const raw = example(); delete raw.goal_monthly; delete raw.owner;
  assert.equal(loadPremises(raw).scenarios.provavel.goal_monthly, undefined);
});

test('a bare goal number names the field', () => {
  const raw = example(); raw.goal_monthly = 5000; fails(raw, 'goal_monthly');
});

test('legacy owner living cost becomes goal_monthly', () => {
  const raw = example(); delete raw.goal_monthly;
  raw.owner = { living_cost_monthly: { v: 4000, src: 'estimado' } };
  assert.equal(loadPremises(raw).scenarios.provavel.goal_monthly, 4000);
});

test('reference goals must be plain numbers', () => {
  const raw = example(); raw.reference_goals = [1000, 'two']; fails(raw, 'reference_goals');
});

test('fixed costs can be listed item by item, as the owner told them', async () => {
  const { loadPremises } = await import('../../skills/product-pricing/premises.mjs');
  const { example } = await import('./helpers.mjs');
  const raw = example();
  delete raw.costs.fixed_monthly;
  raw.costs.fixed_items = [
    { name: 'Hosting', v: 120, src: 'informado' },
    { name: 'Database', v: 80, src: 'informado', ref: 'invoice of December' },
  ];
  const { scenarios, sources } = loadPremises(raw);
  assert.equal(scenarios.provavel.costs.fixed_monthly, 200);
  assert.ok(sources.some(s => s.path === 'costs.fixed_items[0]' && s.name === 'Hosting' && s.src === 'informado'));
});

test('fixed_items and fixed_monthly cannot both be given', async () => {
  const { loadPremises, PremiseError } = await import('../../skills/product-pricing/premises.mjs');
  const { example } = await import('./helpers.mjs');
  const raw = example();
  raw.costs.fixed_items = [{ name: 'Hosting', v: 120, src: 'informado' }];
  assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === 'costs.fixed_items');
});

test('a fixed item needs a name', async () => {
  const { loadPremises, PremiseError } = await import('../../skills/product-pricing/premises.mjs');
  const { example } = await import('./helpers.mjs');
  const raw = example(); delete raw.costs.fixed_monthly;
  raw.costs.fixed_items = [{ v: 120, src: 'informado' }];
  assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === 'costs.fixed_items[0]');
});
