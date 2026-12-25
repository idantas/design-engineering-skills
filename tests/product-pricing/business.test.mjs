import { test } from 'node:test';
import assert from 'node:assert/strict';
import { simulateBusiness } from '../../skills/product-pricing/model.mjs';
import { scenario, oneTime, close } from './helpers.mjs';

const short = (r) => { r.horizon_months = 3; };

test('three months of the example', () => {
  const s = simulateBusiness(scenario(short));
  assert.equal(s.months.length, 3);
  assert.ok(close(s.months[0].net, -835));
  assert.ok(close(s.months[2].active, 27.1));
  assert.ok(close(s.months[2].cumulative, -1552.35));
  assert.equal(s.breakeven_month, null);
  assert.equal(s.monthly_profit_month, null);
});

test('breakeven month is found inside a long horizon', () => {
  const s = simulateBusiness(scenario((r) => { r.horizon_months = 36; }));
  assert.ok(s.monthly_profit_month !== null);
  assert.ok(s.breakeven_month !== null && s.breakeven_month >= s.monthly_profit_month);
  assert.ok(s.months[s.breakeven_month - 1].cumulative >= 0);
  assert.ok(s.months[s.breakeven_month - 2].cumulative < 0);
});

test('first founder spots pay the founder price', () => {
  const s = simulateBusiness(scenario((r, P) => { short(r); r.acquisition.founder_spots = P(5); r.acquisition.founder_price = P(30); }));
  assert.ok(close(s.months[0].revenue, 5 * 27 + 5 * 45));
  assert.ok(close(s.months[1].revenue, (5 * 27 + 5 * 45) * 0.9 + 10 * 45));
});

test('founder spots larger than all customers', () => {
  const s = simulateBusiness(scenario((r, P) => { short(r); r.acquisition.founder_spots = P(1000); r.acquisition.founder_price = P(30); }));
  assert.ok(close(s.months[0].revenue, 10 * 27));
  assert.ok(s.months.every(m => m.active >= 0));
});

test('free months: no revenue while free', () => {
  const s = simulateBusiness(scenario((r, P) => { short(r); r.acquisition.free_months = P(1); }));
  assert.equal(s.months[0].revenue, 0);
  assert.ok(close(s.months[1].revenue, 9 * 45));
});

test('one-time: upfront revenue, no renewal inside a short window', () => {
  const s = simulateBusiness(scenario((r, P) => { oneTime(r, P); r.plans[0].update_window_months = P(24); }));
  assert.ok(close(s.months[0].revenue, 10 * 386.1));
  assert.ok(close(s.months[1].revenue, 10 * 386.1)); // only the new cohort pays
});

test('one-time: renewal after the update window', () => {
  const s = simulateBusiness(scenario((r, P) => { oneTime(r, P); r.plans[0].update_window_months = P(2); r.horizon_months = 3; }));
  // month 3: new cohort 10 × 386.1 + month-1 cohort (10 × 0.9 × 0.9 = 8.1 left) × 0.5 renewing × 200 × 0.9
  assert.ok(close(s.months[2].revenue, 10 * 386.1 + 8.1 * 0.5 * 180));
});

test('one-time: renews every window, not only once', () => {
  const s = simulateBusiness(scenario((r, P) => {
    oneTime(r, P); r.horizon_months = 25; r.churn_monthly = P(0); r.plans[0].renewal_rate = P(1);
    r.scenarios.provavel.new_customers_per_month = P(1);
  }));
  // month 25: new customer 386.1 + month-13 cohort first renewal 180 + month-1 cohort second renewal 180
  assert.ok(close(s.months[24].revenue, 386.1 + 180 + 180));
});
