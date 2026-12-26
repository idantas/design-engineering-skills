// Fixes from the v4 review and the first real run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics, simulateBusiness, ladder, sensitivity } from '../../skills/product-pricing/model.mjs';
import { loadPremises, PremiseError } from '../../skills/product-pricing/premises.mjs';
import { renderPage, markdown } from '../../skills/product-pricing/chart.mjs';
import { scenario, example, close } from './helpers.mjs';

test('only the exact charts marker passes through the markdown unescaped', () => {
  const html = markdown('<!-- x --><img src=x onerror=alert(1)><!-- y -->\n\n<!-- charts -->');
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('<!-- charts -->'));
});

test('$ patterns in names do not corrupt the page', () => {
  const raw = example(); raw.plans[0].id = 'pro$`';
  const { base, scenarios, currency } = loadPremises(raw);
  const results = {};
  for (const [n, p] of Object.entries(scenarios)) {
    const unit = unitEconomics(p), business = simulateBusiness(p);
    results[n] = { business, ladder: ladder(p, unit, business), sensitivity: [] };
  }
  const html = renderPage({ lang: 'en', runs: [{ name: 'r', product: 'x', currency, plans: base.plans, scenarios, results, sensPaths: {} }], report: '# T\n\nINTRO-TEXT\n\n<!-- charts -->\n\n## B' });
  assert.equal(html.split('INTRO-TEXT').length - 1, 1);
});

test('an estimated fixed item is part of the sensitivity', () => {
  const p = scenario((r, P) => { delete r.costs.fixed_monthly; r.costs.fixed_items = [{ name: 'Hosting', v: 200, src: 'estimado' }]; });
  const s = sensitivity(p, ['costs.fixed_items[0].v']);
  assert.equal(s.length, 1);
  assert.notEqual(s[0].breakeven_month.high, s[0].breakeven_month.low);
});

test('a fixed item without a value is a premise error', () => {
  const raw = example(); delete raw.costs.fixed_monthly; raw.costs.fixed_items = [{ name: 'Hosting' }];
  assert.throws(() => loadPremises(raw), e => e instanceof PremiseError && e.path === 'costs.fixed_items[0]');
});

test('the premise error message names every source', () => {
  const raw = example(); raw.costs.tax_pct = 0.1;
  assert.throws(() => loadPremises(raw), e => /informado/.test(e.message));
});

test('a scenario can override the fixed cost when the base lists items', () => {
  const raw = example(); delete raw.costs.fixed_monthly;
  raw.costs.fixed_items = [{ name: 'Hosting', v: 200, src: 'informado' }];
  raw.scenarios.pessimista.costs = { fixed_monthly: { v: 500, src: 'estimado' } };
  const { scenarios } = loadPremises(raw);
  assert.equal(scenarios.pessimista.costs.fixed_monthly, 500);
  assert.equal(scenarios.provavel.costs.fixed_monthly, 200);
});

test('a trial shorter than a month makes the first month pay only its paid part', () => {
  const b = simulateBusiness(scenario((r, P) => { r.acquisition.free_months = P(0.25); }));
  // 10 customers × 50 × 0.75 × 0.9 tax
  assert.ok(close(b.months[0].revenue, 10 * 50 * 0.75 * 0.9));
  assert.ok(close(b.months[1].revenue, 10 * 0.9 * 45 + 10 * 50 * 0.75 * 0.9));
});

test('a plan can have its own churn', () => {
  const p = scenario((r, P) => {
    r.plans = [
      { id: 'solo', model: 'subscription', share: P(0.5), price: P(50) },
      { id: 'team', model: 'subscription', share: P(0.5), price: P(50), churn_monthly: P(0) },
    ];
  });
  const b = simulateBusiness(p);
  // month 2: solo cohort 5 × 0.9 + team 5 × 1 + 10 new
  assert.ok(close(b.months[1].active, 4.5 + 5 + 10));
  const u = unitEconomics(p);
  assert.ok(u.team.full.cac_payback_months <= u.solo.full.cac_payback_months);
});
