import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics, simulateBusiness, ladder } from '../../skills/product-pricing/model.mjs';
import { loadPremises, PremiseError } from '../../skills/product-pricing/premises.mjs';
import { scenario, example, close } from './helpers.mjs';

// Two plans, half the customers each. `team` gets whatever `extra` adds.
const twoPlans = (extra = () => ({})) => (r, P) => {
  r.plans = [
    { id: 'solo', model: 'subscription', share: P(0.5), price: P(50) },
    { id: 'team', model: 'subscription', share: P(0.5), price: P(50), ...extra(P) },
  ];
};

test('a plan can have its own serving cost', () => {
  const u = unitEconomics(scenario(twoPlans(P => ({ costs: { support_hours_per_customer_month: P(0.5) } }))));
  assert.ok(close(u.solo.full.contribution, 36.5));
  // cogs = 1 + 0.5 + 3 + 0.5 × 40 = 24.5
  assert.ok(close(u.team.full.contribution, 20.5));
});

test('a plan can have its own acquisition cost', () => {
  const base = simulateBusiness(scenario(twoPlans()));
  const own = simulateBusiness(scenario(twoPlans(P => ({ acquisition: { cac: P(300) } }))));
  // 5 team customers × (300 − 100) more in month 1
  assert.ok(close(own.months[0].costs - base.months[0].costs, 1000));
  const u = unitEconomics(scenario(twoPlans(P => ({ acquisition: { cac: P(300) } }))));
  assert.ok(u.team.full.cac_payback_months > u.solo.full.cac_payback_months);
});

test('the ladder counts each plan\'s acquisition cost', () => {
  const p = scenario(twoPlans(P => ({ acquisition: { cac: P(300) } })));
  const unit = unitEconomics(p), business = simulateBusiness(p);
  const step3 = ladder(p, unit, business)[2];
  // need = ceil((200 + 10 × (0.5 × 100 + 0.5 × 300)) / 36.5) = ceil(2200 / 36.5)
  assert.equal(step3.customers_needed, Math.ceil(2200 / 36.5));
});

test('the founder price can apply to some plans only', () => {
  const edit = (onlySolo) => (r, P) => {
    twoPlans(P2 => ({ price: P2(100) }))(r, P);
    r.acquisition.founder_spots = P(5); r.acquisition.founder_price = P(30);
    if (onlySolo) r.acquisition.founder_plans = ['solo'];
  };
  const some = scenario(edit(true));
  assert.equal(unitEconomics(some).team.founder, null);
  assert.ok(unitEconomics(some).solo.founder);
  // month 1: 5 solo founders at 30 and 5 team at 100, tax 10%
  assert.ok(close(simulateBusiness(some).months[0].revenue, 5 * 30 * 0.9 + 5 * 100 * 0.9));
  // without founder_plans the 5 spots split across both plans, as before
  const all = scenario(edit(false));
  assert.ok(close(simulateBusiness(all).months[0].revenue, 2.5 * 30 * 0.9 * 2 + 2.5 * 0.9 * (50 + 100)));
});

test('founder_plans must name existing plans', () => {
  const raw = example();
  raw.acquisition.founder_spots = { v: 5, src: 'estimado' }; raw.acquisition.founder_price = { v: 30, src: 'estimado' };
  raw.acquisition.founder_plans = ['nope'];
  assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === 'acquisition.founder_plans');
});

test('a setup fee is paid once, outside the recurring margin', () => {
  const p = scenario((r, P) => { r.plans[0].setup_fee = P(200); });
  const u = unitEconomics(p);
  assert.ok(close(u.solo.full.contribution, 36.5));
  // month 1: 36.5 + 200 × 0.9 − 200 × 2% = 212.5 ≥ CAC 100
  assert.equal(u.solo.full.cac_payback_months, 1);
  const b = simulateBusiness(p);
  assert.ok(close(b.months[0].revenue, 10 * (45 + 180)));
  // month 2: the first cohort does not pay it again
  assert.ok(close(b.months[1].revenue, 10 * 0.9 * 45 + 10 * (45 + 180)));
});

test('a setup fee waits for the end of the free months', () => {
  const b = simulateBusiness(scenario((r, P) => { r.plans[0].setup_fee = P(200); r.acquisition.free_months = P(1); }));
  assert.equal(b.months[0].revenue, 0);
  assert.ok(close(b.months[1].revenue, 10 * 0.9 * (45 + 180)));
});

test('seats per customer multiply the price and the per-seat cost', () => {
  const u = unitEconomics(scenario((r, P) => { r.plans[0].seats_per_customer = P(5); }));
  // paid 250 → net 225; cogs = 250 × 2% + 0.5 + 5 × (3 + 4) = 40.5
  assert.ok(close(u.solo.full.net_revenue, 225));
  assert.ok(close(u.solo.full.contribution, 184.5));
});

test('seats must be positive', () => {
  const raw = example(); raw.plans[0].seats_per_customer = { v: 0, src: 'estimado' };
  assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === 'plans[0].seats_per_customer');
});
