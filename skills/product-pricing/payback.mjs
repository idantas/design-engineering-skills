#!/usr/bin/env node
// Usage: node payback.mjs <premissas.json> [more.json …] [--report <report.md>] [--out <dir>] [--date AAAA-MM-DD] [--no-page]
// Each premises file is one run. Prints every number as JSON on stdout and writes one
// pricing-<date>.html with every run (never overwrites; a second run gets -2). With --report the
// page takes the report's name (pricing-x.md → pricing-x.html) and replaces it on a rerun. --no-page: numbers only.
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve, basename, extname } from 'node:path';
import { loadPremises, PremiseError } from './premises.mjs';
import { unitEconomics, simulateBusiness, ladder, sensitivity } from './model.mjs';
import { renderPage } from './chart.mjs';

function fail(message) {
  process.stderr.write(message + '\n');
  process.exit(1);
}

const USAGE = 'usage: node payback.mjs <premissas.json> [more.json …] [--report <report.md>] [--out <dir>] [--date AAAA-MM-DD] [--no-page]';
const args = process.argv.slice(2);
const WITH_VALUE = ['--out', '--date', '--report'];
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !WITH_VALUE.includes(args[i - 1]));
if (!files.length) fail(USAGE);

// Estimated premises that can move the verdict: costs, acquisition, churn and volume.
const VARIES = /^(costs|acquisition)\.|^plans\[\d+\]\.(costs\.|acquisition\.|seats_per_customer$|setup_fee$|churn_monthly$)|^churn_monthly$|^new_customers_per_month$/;

function runFile(file) {
  let raw;
  try { raw = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { fail(`cannot read ${file}: ${e.message}`); }
  let loaded;
  try { loaded = loadPremises(raw); } catch (e) { if (e instanceof PremiseError) fail(files.length > 1 ? `${file}: ${e.message}` : e.message); throw e; }

  const estimated = name => [...new Set(loaded.sources
    .filter(s => s.src === 'estimado')
    .map(s => s.path.replace(/^scenarios\.([^.]+)\./, (all, n) => (n === name ? '' : '\u0000')))
    .map(path => (/^costs\.fixed_items\[\d+\]$/.test(path) ? `${path}.v` : path))
    .filter(path => VARIES.test(path)))];

  const scenarios = {}, sensPaths = {};
  for (const [name, p] of Object.entries(loaded.scenarios)) {
    const unit = unitEconomics(p);
    const business = simulateBusiness(p);
    sensPaths[name] = estimated(name);
    scenarios[name] = { unit, business, ladder: ladder(p, unit, business), sensitivity: sensitivity(p, sensPaths[name]).slice(0, 5) };
  }
  const warnings = Object.values(loaded.scenarios).some(p => typeof p.goal_monthly !== 'number')
    ? ['no goal_monthly: step 4 shows the customers needed for reference goals instead of a verdict'] : [];
  const product = raw.product ?? 'Product';
  return {
    out: { file, product, run: raw.run ?? product, currency: loaded.currency, scenarios, sources: loaded.sources, warnings },
    page: {
      name: raw.run ?? (files.length > 1 ? basename(file, '.json') : product), product, currency: loaded.currency,
      plans: loaded.base.plans, scenarios: loaded.scenarios, sensPaths,
      results: Object.fromEntries(Object.entries(scenarios).map(([n, s]) => [n, { business: s.business, ladder: s.ladder, sensitivity: s.sensitivity }])),
    },
    lang: raw.lang ?? 'en',
  };
}

const runs = files.map(runFile);
let report = '';
const reportPath = opt('--report');
if (reportPath) { try { report = readFileSync(reportPath, 'utf8'); } catch (e) { fail(`cannot read ${reportPath}: ${e.message}`); } }

let html_path = null, replaced = false;
if (!args.includes('--no-page')) {
  const now = new Date();
  const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const date = opt('--date') ?? local;
  const dir = resolve(opt('--out') ?? (existsSync('docs') && statSync('docs').isDirectory() ? 'docs' : '.'));
  mkdirSync(dir, { recursive: true });
  const page = renderPage({ lang: runs[0].lang, runs: runs.map(r => r.page), report });
  if (reportPath) {
    // The page of a report is named after it and replaced when that report is run again.
    html_path = join(dir, `${basename(reportPath, extname(reportPath))}.html`);
    replaced = existsSync(html_path);
    writeFileSync(html_path, page);
  } else {
    html_path = join(dir, `pricing-${date}.html`);
    for (let n = 2; existsSync(html_path); n++) html_path = join(dir, `pricing-${date}-${n}.html`);
    writeFileSync(html_path, page, { flag: 'wx' });
  }
}

const { file, run, ...first } = runs[0].out;
const output = runs.length === 1 ? { html_path, replaced, ...first } : { html_path, replaced, runs: runs.map(r => r.out) };
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
