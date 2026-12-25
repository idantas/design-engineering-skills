#!/usr/bin/env node
// Usage: node payback.mjs <premissas.json> [--out <dir>] [--date AAAA-MM-DD]
// Prints every number as JSON on stdout and writes pricing-<date>.html (never overwrites).
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadPremises, PremiseError } from './premises.mjs';
import { unitEconomics, simulateBusiness, ladder } from './model.mjs';
import { renderHtml } from './chart.mjs';

function fail(message) {
  process.stderr.write(message + '\n');
  process.exit(1);
}

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const file = args.find((a, i) => !a.startsWith('--') && !['--out', '--date'].includes(args[i - 1]));
if (!file) fail('usage: node payback.mjs <premissas.json> [--out <dir>] [--date AAAA-MM-DD]');

let raw;
try { raw = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { fail(`cannot read ${file}: ${e.message}`); }

let loaded;
try { loaded = loadPremises(raw); } catch (e) { if (e instanceof PremiseError) fail(e.message); throw e; }

const scenarios = {};
for (const [name, p] of Object.entries(loaded.scenarios)) {
  const unit = unitEconomics(p);
  const business = simulateBusiness(p);
  scenarios[name] = { unit, business, ladder: ladder(p, unit, business) };
}

const warnings = Object.values(loaded.scenarios).some(p => typeof p.goal_monthly !== 'number')
  ? ['no goal_monthly: step 4 shows the customers needed for reference goals instead of a verdict'] : [];

const date = opt('--date') ?? new Date().toISOString().slice(0, 10);
const dir = resolve(opt('--out') ?? (existsSync('docs') && statSync('docs').isDirectory() ? 'docs' : '.'));
mkdirSync(dir, { recursive: true });
let html_path = join(dir, `pricing-${date}.html`);
for (let n = 2; existsSync(html_path); n++) html_path = join(dir, `pricing-${date}-${n}.html`);

writeFileSync(html_path, renderHtml({
  product: raw.product ?? 'Product', currency: loaded.currency, lang: raw.lang ?? 'en',
  scenarios: Object.fromEntries(Object.entries(scenarios).map(([n, s]) => [n, { business: s.business, ladder: s.ladder }])),
}), { flag: 'wx' });

process.stdout.write(JSON.stringify({ html_path, currency: loaded.currency, scenarios, sources: loaded.sources, warnings }, null, 2) + '\n');
