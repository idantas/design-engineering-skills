import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sensitivity } from '../../skills/product-pricing/model.mjs';
import { scenario } from './helpers.mjs';

const PATHS = ['costs.support_hours_per_customer_month', 'costs.fixed_monthly', 'costs.units_per_customer_month'];

test('finds the premise that flips the margin verdict and where it flips', () => {
  const p = scenario((r, P) => { r.costs.support_hours_per_customer_month = P(0.4); });
  const s = sensitivity(p, PATHS);
  const support = s.find(x => x.path === 'costs.support_hours_per_customer_month');
  assert.equal(support.base, 0.4);
  assert.equal(support.low, 0.2);
  assert.equal(support.high, 0.8);
  assert.ok(support.flips.includes('gross_margin'));
  // margin = (40.5 − 40x) / 45 ≥ 0.45 ⇔ x ≤ 0.50625
  assert.ok(Math.abs(support.flip_at - 0.50625) < 0.001, support.flip_at);
});

test('premises that flip a verdict come first, then the largest effect', () => {
  const p = scenario((r, P) => { r.costs.support_hours_per_customer_month = P(0.4); });
  const s = sensitivity(p, PATHS);
  const firstQuiet = s.findIndex(x => x.flips.length === 0);
  if (firstQuiet >= 0) assert.ok(s.slice(firstQuiet).every(x => x.flips.length === 0));
  for (const x of s) assert.ok('margin' in x && 'breakeven_month' in x && 'low' in x.margin && 'high' in x.margin);
});

test('does not change the premises it was given', () => {
  const p = scenario();
  const before = JSON.stringify(p);
  sensitivity(p, PATHS);
  assert.equal(JSON.stringify(p), before);
});

test('works on a plan path and skips zeros', () => {
  const p = scenario((r, P) => { r.plans[0].costs = { support_hours_per_customer_month: P(0.4) }; r.costs.fixed_monthly = P(0); });
  const s = sensitivity(p, ['plans[0].costs.support_hours_per_customer_month', 'costs.fixed_monthly']);
  assert.deepEqual(s.map(x => x.path), ['plans[0].costs.support_hours_per_customer_month']);
  assert.ok(s[0].flips.includes('gross_margin'));
});

test('flip_at follows the margin even when another verdict flips first on the other side', () => {
  // support 0.6 h: margin fails (< 0.50625); at half it passes; at double the CAC payback also changes
  const p = scenario((r, P) => { r.costs.support_hours_per_customer_month = P(0.6); });
  const support = sensitivity(p, PATHS).find(x => x.path === 'costs.support_hours_per_customer_month');
  assert.equal(support.flip_key, 'gross_margin');
  assert.ok(Math.abs(support.flip_at - 0.50625) < 0.001, support.flip_at);
});
