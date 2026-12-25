import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics, simulateBusiness, ladder } from '../../skills/product-pricing/model.mjs';
import { scenario } from './helpers.mjs';

const full = (edit, name) => { const p = scenario(edit, name); const b = simulateBusiness(p); return { b, l: ladder(p, unitEconomics(p), b) }; };
const run = (edit, name) => full(edit, name).l;
const step = (l, n) => l.find(s => s.step === n);

test('example climbs the four steps with the expected customer counts', () => {
  const l = run((r, P) => { r.acquisition.free_months = P(1); });
  assert.deepEqual(l.map(s => s.name), ['gross_margin', 'cac_payback', 'pays_monthly', 'goal']);
  assert.equal(step(l, 1).pass, true);
  assert.equal(step(l, 1).threshold, 0.45);
  assert.equal(step(l, 2).pass, true);
  assert.equal(step(l, 2).value, 5);
  // fixed 200 + acquisition 10 × 100 a month, over 36.5 per customer
  assert.equal(step(l, 3).customers_needed, 33);
  // plus the goal of 3000
  assert.equal(step(l, 4).threshold, 3000);
  assert.equal(step(l, 4).customers_needed, 116);
});

test('pays monthly is reached in the first month with profit ≥ 0', () => {
  const { b, l } = full((r) => { r.horizon_months = 36; });
  assert.equal(step(l, 3).reached_month, b.monthly_profit_month);
  assert.equal(step(l, 3).pass, b.monthly_profit_month !== null);
});

test('likely example never reaches the goal: 100 steady customers pay 3650 − 200 fixed − 1000 acquisition < 3000', () => {
  const l = run((r) => { r.horizon_months = 48; });
  assert.equal(step(l, 4).reached_month, null);
  assert.equal(step(l, 4).pass, false);
});

test("the goal is reached only when the month's profit covers it", () => {
  const { b, l } = full((r) => { r.horizon_months = 48; }, 'otimista');
  const s = step(l, 4);
  assert.equal(typeof s.reached_month, 'number');
  assert.ok(b.months[s.reached_month - 1].net >= 3000);
  assert.ok(b.months[s.reached_month - 2].net < 3000);
  assert.equal(s.profit_last_month, b.months.at(-1).net);
});

test('without a goal, step 4 shows references instead of a verdict', () => {
  const { b, l } = full((r) => { delete r.goal_monthly; });
  const s = step(l, 4);
  assert.equal(s.pass, false);
  assert.equal(s.reason, 'no goal');
  assert.equal(s.customers_needed, null);
  assert.deepEqual(s.references, [{ goal: 5000, customers_needed: 170 }, { goal: 10000, customers_needed: 307 }, { goal: 20000, customers_needed: 581 }]);
  assert.equal(s.profit_last_month, b.months.at(-1).net);
});

test('legacy owner living cost becomes the goal', () => {
  const l = run((r, P) => { delete r.goal_monthly; r.owner = { living_cost_monthly: P(3000), market_hourly_rate: P(100), hours_per_month: P(80) }; });
  assert.equal(step(l, 4).threshold, 3000);
  assert.equal(step(l, 4).customers_needed, 116);
});

test('software without AI cost uses the SaaS margin threshold', () => {
  const l = run((r, P) => { r.costs.variable_per_unit = P(0); });
  assert.equal(step(l, 1).threshold, 0.76);
});

test('thresholds can be overridden', () => {
  const l = run((r, P) => { r.thresholds = { gross_margin_min: P(0.9), cac_payback_max_months: P(3) }; r.acquisition.free_months = P(1); });
  assert.equal(step(l, 1).pass, false);
  assert.equal(step(l, 2).pass, false);
});

test('negative contribution: no customer count, no Infinity or NaN', () => {
  for (const edit of [(r, P) => { r.plans[0].price = P(5); }, (r, P) => { r.plans[0].price = P(5); delete r.goal_monthly; }]) {
    const l = run(edit);
    assert.equal(step(l, 3).customers_needed, null);
    assert.equal(step(l, 4).customers_needed, null);
    assert.match(step(l, 3).reason, /contribution per customer/);
    assert.equal(step(l, 2).pass, false);
    assert.ok(!/Infinity|NaN/.test(JSON.stringify(l)));
  }
});

test('blended margin is weighted by revenue, not by share', () => {
  const l = run((r, P) => {
    r.costs.variable_per_unit = P(0); r.costs.support_hours_per_customer_month = P(0); r.costs.payment_fee_fixed = P(0.5);
    r.plans = [
      { id: 'cheap', model: 'subscription', share: P(0.5), price: P(10) },
      { id: 'pro', model: 'subscription', share: P(0.5), price: P(1000) },
    ];
  });
  // cheap: net 9, cogs 0.7 → 8.3; pro: net 900, cogs 20.5 → 879.5; (8.3 + 879.5) / 909
  assert.ok(Math.abs(step(l, 1).value - 887.8 / 909) < 1e-9);
  assert.equal(step(l, 1).pass, true);
});

test('reference goals follow the amounts offered to the owner', () => {
  const l = run((r) => { delete r.goal_monthly; r.reference_goals = [1000, 2000]; });
  assert.deepEqual(step(l, 4).references, [{ goal: 1000, customers_needed: 61 }, { goal: 2000, customers_needed: 88 }]);
});
