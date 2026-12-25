import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unitEconomics, simulateBusiness, ladder } from '../../skills/product-pricing/model.mjs';
import { renderHtml } from '../../skills/product-pricing/chart.mjs';
import { example } from './helpers.mjs';
import { loadPremises } from '../../skills/product-pricing/premises.mjs';

function input(product = 'Example AI assistant', raw = example()) {
  const { scenarios } = loadPremises(raw);
  const out = {};
  for (const [name, p] of Object.entries(scenarios)) {
    const unit = unitEconomics(p), business = simulateBusiness(p);
    out[name] = { business, ladder: ladder(p, unit, business) };
  }
  return { product, currency: 'BRL', scenarios: out };
}

test('a full static page', () => {
  const html = renderHtml(input());
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('prefers-color-scheme: dark'));
  assert.ok(!/https?:\/\//.test(html.replace('http://www.w3.org/2000/svg', '')));
  assert.ok(!/<script/i.test(html));
});

test('one line per scenario, a zero line and a table view', () => {
  const html = renderHtml(input());
  assert.equal((html.match(/<path class="line/g) || []).length, 3);
  assert.ok(html.includes('class="zero"'));
  assert.ok(html.includes('<table'));
  for (const name of ['pessimista', 'provavel', 'otimista']) assert.ok(html.includes(name));
});

test('product name is escaped', () => {
  const html = renderHtml(input('<b>x</b>'));
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(!html.includes('<b>x</b>'));
});

test('without a goal the ladder shows the reference goals', () => {
  const raw = example(); delete raw.goal_monthly;
  const html = renderHtml({ ...input(undefined, raw), lang: 'pt' });
  for (const n of ['170', '307', '581']) assert.ok(html.includes(n), n);
  assert.ok(html.includes('Deixa a meta'));
});
