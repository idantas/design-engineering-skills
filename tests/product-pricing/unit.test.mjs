import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics } from '../../skills/product-pricing/model.mjs';
import { scenario, oneTime, close } from './helpers.mjs';

test('subscription unit economics with one free month', () => {
  const u = unitEconomics(scenario((r, P) => { r.acquisition.free_months = P(1); }));
  assert.ok(close(u.solo.full.net_revenue, 45));
  assert.ok(close(u.solo.full.cogs, 8.5));
  assert.ok(close(u.solo.full.contribution, 36.5));
  assert.ok(Math.abs(u.solo.full.gross_margin_pct - 0.8111) < 1e-3);
  assert.equal(u.solo.full.cac_payback_months, 4);
  assert.equal(u.solo.founder, null);
});

test('referral discount is capped', () => {
  const u = unitEconomics(scenario((r, P) => { r.acquisition.referrals_per_customer = P(2); }));
  assert.ok(close(u.solo.full.contribution, 29.9));
});

test('founder unit uses the founder price', () => {
  const u = unitEconomics(scenario((r, P) => { r.acquisition.founder_spots = P(5); r.acquisition.founder_price = P(30); }));
  // 30 × 0.9 = 27; cogs = 0.6 + 0.5 + 3 + 4 = 8.1
  assert.ok(close(u.solo.founder.contribution, 18.9));
});

test('one-time plan pays CAC back in month 1', () => {
  const u = unitEconomics(scenario(oneTime));
  assert.equal(u.pro.full.cac_payback_months, 1);
  assert.ok(close(u.pro.full.net_revenue, 386.1 / 12));
});

test('price below cost gives null payback', () => {
  const u = unitEconomics(scenario((r, P) => { r.plans[0].price = P(5); }));
  assert.ok(u.solo.full.contribution < 0);
  assert.equal(u.solo.full.cac_payback_months, null);
});
