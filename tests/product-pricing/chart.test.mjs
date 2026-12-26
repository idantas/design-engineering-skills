import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { unitEconomics, simulateBusiness, ladder, sensitivity } from '../../skills/product-pricing/model.mjs';
import { renderPage, markdown } from '../../skills/product-pricing/chart.mjs';
import { example } from './helpers.mjs';
import { loadPremises } from '../../skills/product-pricing/premises.mjs';

const PATHS = ['costs.support_hours_per_customer_month', 'costs.fixed_monthly'];
function run(name = 'Example AI assistant', raw = example()) {
  const { base, scenarios, currency } = loadPremises(raw);
  const results = {}, sensPaths = {};
  for (const [n, p] of Object.entries(scenarios)) {
    const unit = unitEconomics(p), business = simulateBusiness(p);
    sensPaths[n] = PATHS;
    results[n] = { business, ladder: ladder(p, unit, business), sensitivity: sensitivity(p, PATHS) };
  }
  return { name, product: raw.product, currency, plans: base.plans, scenarios, results, sensPaths };
}
const page = (opts = {}) => renderPage({ lang: 'en', runs: [run()], ...opts });
// The visible page, without the embedded script (which holds the same templates).
const body = html => html.slice(0, html.indexOf('<script>'));

test('one self-contained page that works in light and dark', () => {
  const html = page();
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('prefers-color-scheme: dark'));
  assert.ok(!/<script[^>]+src=|<link[^>]+href=|src="https?:/i.test(html));
  assert.ok(html.includes('name="viewport"'));
});

test('one line per scenario on both charts, a zero line and a table view', () => {
  const html = page();
  assert.equal((body(html).match(/<path class="line/g) || []).length, 6);
  assert.ok(html.includes('class="zero"'));
  assert.ok(html.includes('<details>'));
  for (const name of ['pessimista', 'provavel', 'otimista']) assert.ok(html.includes(name));
});

test('a price control per plan', () => {
  const html = page();
  assert.ok(html.includes('type="range" data-plan="solo"'));
  assert.ok(html.includes('type="number" data-plan="solo" value="50"'));
});

test('several runs on one page, each with its tab', () => {
  const html = renderPage({ lang: 'en', runs: [run('Run A'), run('Run B')] });
  assert.equal((html.match(/<section class="run"/g) || []).length, 2);
  assert.ok(html.includes('role="tablist"'));
  assert.ok(html.includes('Run A') && html.includes('Run B'));
});

test('the report goes in, with the numbers after its first section', () => {
  const html = page({ report: '# Title\n\n## 1. Answers\n\nPrice **50**.\n\n## 2. Verdict\n\nText.' });
  const answers = html.indexOf('1. Answers'), numbers = html.indexOf('class="numbers-block"'), verdict = html.indexOf('2. Verdict');
  assert.ok(answers < numbers && numbers < verdict);
  assert.ok(html.includes('<strong>50</strong>'));
});

test('the report can place the numbers itself', () => {
  const html = page({ report: '# T\n\n## A\n\n<!-- charts -->\n\n## B' });
  assert.ok(html.indexOf('class="numbers-block"') < html.indexOf('<h2>B'));
  assert.ok(html.indexOf('<h2>A') < html.indexOf('class="numbers-block"'));
});

test('names are escaped', () => {
  const html = renderPage({ lang: 'en', runs: [run('<b>x</b>')] });
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(!html.includes('<h2><b>x</b>'));
});

test('without a goal the ladder shows the reference goals, not a verdict', () => {
  const raw = example(); delete raw.goal_monthly;
  const html = renderPage({ lang: 'pt', runs: [run('x', raw)] });
  const row = body(html).split('<tr>').find(r => r.includes('Deixa a meta'));
  for (const n of ['170', '307', '581']) assert.ok(row.includes(n), n);
  assert.ok(row.includes('sem meta; clientes para') && row.includes('lucro do último mês'));
  assert.ok(!row.includes('✗'));
});

test('step 3 says it is the monthly profit', () => {
  assert.ok(renderPage({ lang: 'pt', runs: [run()] }).includes('3. Lucro no mês ≥ 0'));
});

test('the sensitivity chart names the premise and where it flips', () => {
  const raw = example(); raw.costs.support_hours_per_customer_month = { v: 0.4, src: 'estimado' };
  const html = renderPage({ lang: 'pt', runs: [run('x', raw)] });
  assert.ok(html.includes('O que decide a margem'));
  assert.ok(html.includes('Horas de suporte por cliente'));
  assert.ok(/vira em 0,5/.test(html));
});

test('the embedded script parses and recomputes with a new price', () => {
  const html = page();
  const script = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  // Parse only: the browser APIs are not here.
  assert.doesNotThrow(() => new vm.Script(script));
  assert.ok(script.includes('function simulateBusiness'));
  assert.ok(!/^export /m.test(script));
});

test('markdown: nested lists, tables, links, and nothing unsafe', () => {
  const html = markdown('- a\n  - b\n- c\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n[ok](premissas.json) [bad](javascript:alert(1)) <img src=x>');
  assert.equal((html.match(/<ul>/g) || []).length, 2);
  assert.ok(html.includes('<td>1</td>'));
  assert.ok(html.includes('<a href="premissas.json">ok</a>'));
  assert.ok(!html.includes('javascript:'));
  assert.ok(html.includes('&lt;img'));
});

test('the y axis always reaches the highest value', () => {
  const raw = example(); raw.costs.support_hours_per_customer_month = { v: 0.4, src: 'estimado' };
  const html = renderPage({ lang: 'en', runs: [run('x', raw)] });
  // every bar of the sensitivity chart ends inside the plot (x ≤ 720 − 8)
  const bars = [...html.matchAll(/<rect class="range" x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)];
  assert.ok(bars.length > 0);
  for (const [, x, w] of bars) assert.ok(Number(x) + Number(w) <= 712.5, `${x} + ${w}`);
});

test('markdown: italic inside bold and bold inside italic', () => {
  assert.equal(markdown('**Users and Habit Zone (Nir Eyal, *Hooked*):** text'), '<p><strong>Users and Habit Zone (Nir Eyal, <em>Hooked</em>):</strong> text</p>');
  assert.equal(markdown('*see **this** now*'), '<p><em>see <strong>this</strong> now</em></p>');
  assert.equal(markdown('**a *x***'), '<p><strong>a <em>x</em></strong></p>');
  assert.equal(markdown('**a** and *b* and 2 * 3'), '<p><strong>a</strong> and <em>b</em> and 2 * 3</p>');
});

test('table cells never split a word; only prose may break long words', () => {
  const html = page();
  const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
  assert.ok(!/main \{[^}]*overflow-wrap: anywhere/.test(css), 'main must not break any word');
  assert.match(css, /p, li \{[^}]*overflow-wrap: anywhere/);
  assert.match(css, /td, th \{[^}]*overflow-wrap: normal; word-break: normal; hyphens: none/);
});
