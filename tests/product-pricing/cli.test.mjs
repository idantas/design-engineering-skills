import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, existsSync, mkdirSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { example } from './helpers.mjs';

const CLI = new URL('../../skills/product-pricing/payback.mjs', import.meta.url).pathname;
function run(dir, raw, ...args) {
  writeFileSync(join(dir, 'premissas.json'), JSON.stringify(raw));
  return spawnSync(process.execPath, [CLI, 'premissas.json', '--date', '2026-12-24', ...args], { cwd: dir, encoding: 'utf8' });
}
const fresh = () => realpathSync(mkdtempSync(join(tmpdir(), 'pricing-')));

test('writes the html and prints the numbers', () => {
  const dir = fresh();
  const r = run(dir, example());
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.ok(out.html_path.endsWith('pricing-2026-12-24.html'));
  assert.ok(existsSync(out.html_path));
  assert.deepEqual(Object.keys(out.scenarios), ['pessimista', 'provavel', 'otimista']);
  assert.ok(out.scenarios.provavel.unit.solo.full.contribution > 0);
  assert.equal(out.scenarios.provavel.ladder.length, 4);
  assert.ok(out.sources.length > 10);
});

test('uses docs/ when it exists', () => {
  const dir = fresh(); mkdirSync(join(dir, 'docs'));
  const out = JSON.parse(run(dir, example()).stdout);
  assert.equal(out.html_path, join(dir, 'docs', 'pricing-2026-12-24.html'));
});

test('never overwrites: second run gets -2', () => {
  const dir = fresh();
  const first = JSON.parse(run(dir, example()).stdout).html_path;
  const before = readFileSync(first, 'utf8');
  const raw = example(); raw.product = 'Changed';
  const second = JSON.parse(run(dir, raw).stdout).html_path;
  assert.ok(second.endsWith('pricing-2026-12-24-2.html'));
  assert.equal(readFileSync(first, 'utf8'), before);
});

test('bad premise: exit 1, names the field, writes nothing', () => {
  const dir = fresh();
  const raw = example(); delete raw.acquisition.cac.src;
  const r = run(dir, raw);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /acquisition\.cac/);
  assert.equal(readdirSync(dir).filter(f => f.endsWith('.html')).length, 0);
});

test('--out creates the folder', () => {
  const dir = fresh();
  const out = JSON.parse(run(dir, example(), '--out', 'new/dir').stdout);
  assert.equal(out.html_path, join(dir, 'new', 'dir', 'pricing-2026-12-24.html'));
});

test('premises without a goal or an owner run', () => {
  const raw = example(); delete raw.goal_monthly; delete raw.owner;
  const r = run(fresh(), raw);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(r.stdout).scenarios.provavel.ladder[3].reason, 'no goal');
});

test('a currency symbol does not crash the chart', () => {
  const dir = fresh();
  const raw = example(); raw.currency = 'R$';
  const r = run(dir, raw);
  assert.equal(r.status, 0, r.stderr);
});

test('each scenario says which estimated premises decide it', () => {
  const raw = example();
  raw.costs.support_hours_per_customer_month = { v: 0.4, src: 'estimado' };
  raw.costs.tax_pct.src = 'benchmark';
  const out = JSON.parse(run(fresh(), raw).stdout);
  const s = out.scenarios.provavel.sensitivity;
  assert.ok(Array.isArray(s) && s.length > 0 && s.length <= 5);
  assert.equal(s[0].path, 'costs.support_hours_per_customer_month');
  assert.ok(s.every(x => x.path !== 'costs.tax_pct'));
  assert.ok(s.every(x => !x.path.startsWith('scenarios.')));
});

test('several premises files make one page with every run', () => {
  const dir = fresh();
  writeFileSync(join(dir, 'a.json'), JSON.stringify(example()));
  const b = example(); b.run = 'Higher price'; b.plans[0].price.v = 70;
  writeFileSync(join(dir, 'b.json'), JSON.stringify(b));
  writeFileSync(join(dir, 'r.md'), '# Report\n\n## 1. Answers\n\nThe price.\n\n## 2. Verdict\n');
  const r = spawnSync(process.execPath, [CLI, 'a.json', 'b.json', '--report', 'r.md', '--date', '2026-12-24'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.runs.length, 2);
  assert.equal(out.runs[1].run, 'Higher price');
  assert.equal(readdirSync(dir).filter(f => f.endsWith('.html')).length, 1);
  const html = readFileSync(out.html_path, 'utf8');
  assert.ok(html.includes('Higher price') && html.includes('1. Answers'));
});

test('a bad file among several names the file', () => {
  const dir = fresh();
  writeFileSync(join(dir, 'a.json'), JSON.stringify(example()));
  const b = example(); delete b.acquisition.cac.src;
  writeFileSync(join(dir, 'b.json'), JSON.stringify(b));
  const r = spawnSync(process.execPath, [CLI, 'a.json', 'b.json'], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /b\.json: .*acquisition\.cac/);
});

test('--no-page prints the numbers and writes nothing', () => {
  const dir = fresh();
  const r = run(dir, example(), '--no-page');
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.html_path, null);
  assert.ok(out.scenarios.provavel);
  assert.equal(readdirSync(dir).filter(f => f.endsWith('.html')).length, 0);
});

test('with --report the page takes the report name and replaces its own earlier page', () => {
  const dir = fresh();
  writeFileSync(join(dir, 'premissas.json'), JSON.stringify(example()));
  writeFileSync(join(dir, 'pricing-2026-12-24-2.md'), '# First\n');
  const go = () => spawnSync(process.execPath, [CLI, 'premissas.json', '--report', 'pricing-2026-12-24-2.md', '--date', '2026-12-24'], { cwd: dir, encoding: 'utf8' });
  const first = JSON.parse(go().stdout);
  assert.equal(first.html_path, join(dir, 'pricing-2026-12-24-2.html'));
  assert.equal(first.replaced, false);
  writeFileSync(join(dir, 'pricing-2026-12-24-2.md'), '# Second\n');
  const second = JSON.parse(go().stdout);
  assert.equal(second.html_path, first.html_path);
  assert.equal(second.replaced, true);
  assert.ok(readFileSync(second.html_path, 'utf8').includes('Second'));
  assert.equal(readdirSync(dir).filter(f => f.endsWith('.html')).length, 1);
});
