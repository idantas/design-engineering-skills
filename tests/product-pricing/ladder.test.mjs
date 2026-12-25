import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics, simulateBusiness, ladder } from '../../skills/product-pricing/model.mjs';
import { scenario } from './helpers.mjs';

const run = (edit) => { const p = scenario(edit); return ladder(p, unitEconomics(p), simulateBusiness(p)); };
const step = (l, n) => l.find(s => s.step === n);

test('example climbs the four steps with the expected customer counts', () => {
  const l = run((r, P) => { r.acquisition.free_months = P(1); });
  assert.deepEqual(l.map(s => s.name), ['gross_margin', 'cac_payback', 'ramen', 'default_alive']);
  assert.equal(step(l, 1).pass, true);
  assert.equal(step(l, 1).threshold, 0.45);
  assert.equal(step(l, 2).pass, true);
  assert.equal(step(l, 2).value, 5);
  // fixed 200 + owner + acquisition 10 × 100 per month, over 36.5 per customer
  assert.equal(step(l, 3).customers_needed, 116);
  assert.equal(step(l, 4).customers_needed, 253);
});

test('likely example never reaches ramen: 100 steady customers pay 3650 − 200 fixed − 1000 acquisition < 3000', () => {
  const l = run((r) => { r.horizon_months = 48; });
  assert.equal(step(l, 3).reached_month, null);
});

test('ramen reached month is a number when the business can get there', () => {
  const p = scenario((r) => { r.horizon_months = 36; }, 'otimista');
  const l = ladder(p, unitEconomics(p), simulateBusiness(p));
  const s3 = step(l, 3);
  assert.equal(typeof s3.reached_month, 'number');
  assert.equal(s3.pass, true);
});

test('steps 3 and 4 not reached inside 12 months fail', () => {
  const l = run();
  assert.equal(step(l, 4).reached_month, null);
  assert.equal(step(l, 4).pass, false);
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
  const l = run((r, P) => { r.plans[0].price = P(5); });
  assert.equal(step(l, 3).customers_needed, null);
  assert.equal(step(l, 4).customers_needed, null);
  assert.match(step(l, 3).reason, /contribution per customer/);
  assert.equal(step(l, 2).pass, false);
  assert.ok(!/Infinity|NaN/.test(JSON.stringify(l)));
});

test('default alive never needs fewer customers than ramen', () => {
  // living cost 3000 > market hours 20 × 100 = 2000: step 4 must still cover the living cost
  const l = run((r, P) => { r.owner.hours_per_month = P(20); });
  assert.equal(step(l, 3).customers_needed, 116);
  assert.equal(step(l, 4).customers_needed, 116);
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

test("ramen and default alive are reached only when the month's profit pays the owner", () => {
  // optimistic: 200 steady customers → 7300 − 200 − 2000 = 5100 a month at most
  const p = scenario((r, P) => { r.horizon_months = 48; r.owner.hours_per_month = P(40); }, 'otimista');
  const b = simulateBusiness(p);
  const l = ladder(p, unitEconomics(p), b);
  for (const [n, owner] of [[3, 3000], [4, 4000]]) {
    const s = step(l, n);
    assert.equal(typeof s.reached_month, 'number', `step ${n} reached`);
    assert.ok(b.months[s.reached_month - 1].net >= owner, `step ${n}: profit covers the owner`);
    assert.ok(b.months[s.reached_month - 2].net < owner, `step ${n}: first such month`);
  }
});
