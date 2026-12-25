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
