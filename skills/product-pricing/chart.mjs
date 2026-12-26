// One pricing page per run of the script: the written report, then the numbers of every
// premises file (a "run"), with a price control that recomputes the curves in the browser.
// One file, no external requests. The browser runs this skill's own model.mjs, embedded
// below, so the page and the script can never disagree.
import { readFileSync } from 'node:fs';

const MODEL_SRC = readFileSync(new URL('./model.mjs', import.meta.url), 'utf8').replace(/^export /gm, '');

// Everything inside view() runs twice: here, for the first render, and in the browser after a
// change. It must not use anything defined outside its own body.
function view() {
  const T = {
    en: {
      locale: 'en-US', runs: 'Run', price: 'Price', reset: 'Back to the report', simulated: 'Simulation: these numbers are not in the report',
      cumulative: 'Cumulative result', cumulativeSub: 'Money in minus money out since month 1. Above zero, the operation has paid for itself.',
      customers: 'Paying customers', customersSub: 'Active customers per month, against how many it takes to profit and to reach the goal',
      month: 'Month', breakeven: 'pays for itself in month', never: 'does not pay for itself in the horizon', profit: 'profit in the month', active: 'customers',
      ladder: 'Profitability ladder', yes: 'yes', no: 'no', monthN: 'month', months: 'months', needs: 'needs', customersN: 'customers',
      steps: { gross_margin: '1. Gross margin', cac_payback: '2. Pays back its acquisition cost', pays_monthly: '3. Monthly profit ≥ 0', goal: '4. Reaches the monthly goal' },
      noGoal: 'no goal; customers for', lastProfit: 'profit in the last month', refProfit: 'monthly profit ≥ 0', refGoal: 'goal',
      decides: 'What decides the margin', decidesSub: 'Each estimated premise at half and at double its value. Bar: gross margin in the likely scenario; line: the margin bar.',
      flipsAt: 'flips at', paysFor: 'pays for itself', table: 'See as a table', none: '—', bar: 'bar',
      paths: {
        'costs.support_hours_per_customer_month': 'Support hours per customer', 'costs.support_hourly_rate': 'Support hourly cost',
        'costs.variable_per_unit': 'Cost per use', 'costs.units_per_customer_month': 'Uses per customer', 'costs.fixed_monthly': 'Fixed cost per month',
        'costs.tax_pct': 'Tax', 'costs.payment_fee_pct': 'Payment fee (%)', 'costs.payment_fee_fixed': 'Payment fee (fixed)', 'costs.initial_investment': 'Initial investment',
        'acquisition.cac': 'Cost to acquire a customer', 'acquisition.free_months': 'Free months', 'acquisition.referrals_per_customer': 'Referrals per customer',
        'acquisition.referral_discount_pct': 'Referral discount', 'acquisition.founder_spots': 'Founder spots', 'acquisition.founder_price': 'Founder price',
        churn_monthly: 'Monthly churn', new_customers_per_month: 'New customers per month', seats_per_customer: 'Seats per customer', setup_fee: 'Setup fee',
      },
    },
    pt: {
      locale: 'pt-BR', runs: 'Rodada', price: 'Preço', reset: 'Voltar ao relatório', simulated: 'Simulação: estes números não estão no relatório',
      cumulative: 'Resultado acumulado', cumulativeSub: 'Dinheiro que entrou menos o que saiu desde o mês 1. Acima de zero, a operação se pagou.',
      customers: 'Clientes pagando', customersSub: 'Clientes ativos por mês, contra quantos precisa para dar lucro e para chegar à meta',
      month: 'Mês', breakeven: 'se paga no mês', never: 'não se paga no horizonte', profit: 'lucro no mês', active: 'clientes',
      ladder: 'Escada de rentabilidade', yes: 'sim', no: 'não', monthN: 'mês', months: 'meses', needs: 'precisa de', customersN: 'clientes',
      steps: { gross_margin: '1. Margem bruta', cac_payback: '2. Paga o custo de aquisição', pays_monthly: '3. Lucro no mês ≥ 0', goal: '4. Deixa a meta mensal' },
      noGoal: 'sem meta; clientes para', lastProfit: 'lucro do último mês', refProfit: 'lucro no mês ≥ 0', refGoal: 'meta',
      decides: 'O que decide a margem', decidesSub: 'Cada premissa estimada pela metade e em dobro. Barra: margem bruta no cenário provável; linha: a régua de margem.',
      flipsAt: 'vira em', paysFor: 'se paga', table: 'Ver em tabela', none: '—', bar: 'régua',
      paths: {
        'costs.support_hours_per_customer_month': 'Horas de suporte por cliente', 'costs.support_hourly_rate': 'Custo da hora de suporte',
        'costs.variable_per_unit': 'Custo por uso', 'costs.units_per_customer_month': 'Usos por cliente', 'costs.fixed_monthly': 'Custo fixo por mês',
        'costs.tax_pct': 'Imposto', 'costs.payment_fee_pct': 'Tarifa de pagamento (%)', 'costs.payment_fee_fixed': 'Tarifa de pagamento (fixa)', 'costs.initial_investment': 'Investimento inicial',
        'acquisition.cac': 'Custo para trazer um cliente', 'acquisition.free_months': 'Meses grátis', 'acquisition.referrals_per_customer': 'Indicações por cliente',
        'acquisition.referral_discount_pct': 'Desconto por indicação', 'acquisition.founder_spots': 'Vagas de fundador', 'acquisition.founder_price': 'Preço de fundador',
        churn_monthly: 'Cancelamento por mês', new_customers_per_month: 'Clientes novos por mês', seats_per_customer: 'Assentos por cliente', setup_fee: 'Implantação',
      },
    },
  };
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function niceTicks(min, max, count = 5) {
    if (min === max) { min -= 1; max += 1; }
    const raw = (max - min) / count;
    const mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw);
    const ticks = [];
    // Always covers max: the last tick is the first one at or above it.
    for (let k = Math.floor(min / step); ; k++) { ticks.push(Math.round(k * step * 1e9) / 1e9); if (k * step >= max - step * 1e-9) break; }
    return ticks;
  }

  function formats(lang, currency) {
    const t = T[lang] ?? T.en;
    const money = new Intl.NumberFormat(t.locale, { style: 'currency', currency, maximumFractionDigits: 0 });
    const cents = new Intl.NumberFormat(t.locale, { style: 'currency', currency, maximumFractionDigits: 2 });
    const num = new Intl.NumberFormat(t.locale, { maximumFractionDigits: 2 });
    const short = new Intl.NumberFormat(t.locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 0 });
    const pct = v => `${num.format(Math.round(v * 1000) / 10)}%`;
    return { t, money: v => money.format(v), cents: v => cents.format(v), num: v => num.format(v), short: v => short.format(v), pct };
  }

  // The likely scenario: 'provavel' or 'likely' when present, else the middle one.
  const likely = names => names.find(n => /^(provavel|provável|likely)$/i.test(n)) ?? names[Math.floor((names.length - 1) / 2)];

  // A line chart with one y-axis. Series: [{ name, cls, values: [per month], marker }].
  // refs: horizontal reference lines [{ y, label }].
  function lineChart({ kind, series, refs = [], yFormat, aria, t }) {
    const W = 720, H = 290, L = 8, R = 120, Top = 22, B = 26;
    const horizon = Math.max(...series.map(s => s.values.length));
    const all = series.flatMap(s => s.values).concat(refs.map(r => r.y), 0);
    const ticks = niceTicks(Math.min(...all), Math.max(...all));
    const yMin = ticks[0], yMax = ticks[ticks.length - 1];
    const x = m => L + (horizon === 1 ? 0 : ((m - 1) / (horizon - 1)) * (W - L - R));
    const y = v => Top + (1 - (v - yMin) / (yMax - yMin)) * (H - Top - B);
    // Value labels sit on their gridline, inside the plot: they never get cut on a narrow screen.
    const grid = ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L}" y="${y(v) - 5}">${esc(yFormat(v))}</text>`).join('');
    const every = Math.ceil(horizon / 12);
    const xTicks = Array.from({ length: horizon }, (_, i) => i + 1).filter(m => (every === 1 ? true : m % every === 0))
      .map(m => `<text class="tick" x="${x(m)}" y="${H - B + 18}" text-anchor="middle">${m}</text>`).join('');
    // Reference lines carry their label inside the plot, just above the line.
    const refLines = refs.map(r => `<line class="ref" x1="${L}" x2="${W - R}" y1="${y(r.y)}" y2="${y(r.y)}"/><text class="tick" x="${W - R - 4}" y="${y(r.y) - 5}" text-anchor="end">${esc(r.label)}</text>`).join('');
    // Series names at the right edge, spread so they never overlap.
    const ends = series.map(s => ({ text: s.name, cls: 'end', y: y(s.values[s.values.length - 1]) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
    const lines = series.map(s => {
      const d = s.values.map((v, j) => `${j ? 'L' : 'M'}${x(j + 1).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
      const mark = s.marker ? `<circle class="mark ${s.cls}" cx="${x(s.marker)}" cy="${y(s.values[s.marker - 1])}" r="5"/>` : '';
      return `<path class="line ${s.cls}" d="${d}"/>${mark}`;
    }).join('') + ends.map(e => `<text class="${e.cls}" x="${W - R + 8}" y="${e.y + 4}">${esc(e.text)}</text>`).join('');
    return `<svg class="chart" data-kind="${kind}" data-l="${L}" data-w="${W - L - R}" data-n="${horizon}" data-top="${Top}" data-bottom="${H - B}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria)}" tabindex="0">
${grid}<line class="zero" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${refLines}${xTicks}
${lines}
<line class="xhair" x1="0" x2="0" y1="${Top}" y2="${H - B}" visibility="hidden"/></svg>`;
  }

  function stepCell(s, f) {
    const { t } = f;
    if (s.reason === 'no goal') {
      return `<span class="muted">${t.none}</span> ${t.noGoal} ${s.references.map(r => `${esc(f.money(r.goal))}: ${r.customers_needed ?? t.none}`).join(' · ')}<br><span class="muted">${t.lastProfit}: ${esc(f.money(s.profit_last_month))}</span>`;
    }
    const icon = s.pass ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>';
    const word = s.pass ? t.yes : t.no;
    if (s.name === 'gross_margin') return `${icon} ${word} · ${f.pct(s.value)} <span class="muted">(${t.bar} ${f.pct(s.threshold)})</span>`;
    if (s.name === 'cac_payback') return `${icon} ${word} · ${s.value === null ? t.none : `${s.value} ${t.months}`}`;
    const need = s.customers_needed === null ? t.none : `${s.customers_needed} ${t.customersN}`;
    return s.pass ? `${icon} ${word} · ${t.monthN} ${s.reached_month} <span class="muted">(${need})</span>` : `${icon} ${word} · <span class="muted">${t.needs} ${need}</span>`;
  }

  function pathLabel(path, run, t) {
    const item = path.match(/^costs\.fixed_items\[(\d+)\]\.v$/);
    if (item) return Object.values(run.scenarios)[0]?.costs.fixed_items?.[Number(item[1])]?.name ?? path;
    const m = path.match(/^plans\[(\d+)\]\.(.*)$/);
    const rest = m ? m[2] : path;
    const label = t.paths[rest] ?? t.paths[rest.replace(/^(costs|acquisition)\./, '')] ?? rest;
    return m ? `${label} (${run.plans[Number(m[1])]?.id ?? m[1]})` : label;
  }
  function pathValue(path, v, f) {
    if (/_pct$|churn_monthly$/.test(path)) return f.pct(v);
    if (/(fixed_items\[\d+\]\.v|hourly_rate|variable_per_unit|fixed_monthly|\.cac|setup_fee|payment_fee_fixed|founder_price|initial_investment)$/.test(path)) return f.cents(v);
    return f.num(v);
  }

  // Floating bars: the margin at half and at double each premise, around the current margin.
  // Each row: the premise name and where it flips on one line, the bar below, full width.
  function sensitivityChart(items, threshold, run, f) {
    const { t } = f;
    if (!items.length) return '';
    const W = 720, rowH = 64, L = 8, R = 8, Top = 8, H = Top + items.length * rowH + 26;
    const vals = items.flatMap(i => [i.margin.low, i.margin.high, i.margin.base]).concat(threshold);
    const ticks = niceTicks(Math.min(...vals), Math.max(...vals), 4);
    const lo = ticks[0], hi = ticks[ticks.length - 1];
    const x = v => L + ((v - lo) / (hi - lo)) * (W - L - R);
    const rows = items.map((i, k) => {
      const yy = Top + k * rowH;
      const a = Math.min(i.margin.low, i.margin.high), b = Math.max(i.margin.low, i.margin.high);
      const note = i.flip_at !== null ? `${t.flipsAt} ${pathValue(i.path, i.flip_at, f)}` : '';
      return `<g class="bar-row" tabindex="0"><title>${esc(pathLabel(i.path, run, t))}: ${esc(pathValue(i.path, i.low, f))} → ${f.pct(i.margin.low)} · ${esc(pathValue(i.path, i.high, f))} → ${f.pct(i.margin.high)}</title>
<text class="label" x="${L}" y="${yy + 18}">${esc(pathLabel(i.path, run, t))}</text><text class="tick" x="${W - R}" y="${yy + 18}" text-anchor="end">${esc(note)}</text>
<rect class="range" x="${x(a)}" y="${yy + 32}" width="${Math.max(x(b) - x(a), 2)}" height="14" rx="4"/>
<line class="base" x1="${x(i.margin.base)}" x2="${x(i.margin.base)}" y1="${yy + 29}" y2="${yy + 49}"/></g>`;
    }).join('');
    const axis = ticks.map((v, k) => `<text class="tick" x="${x(v)}" y="${H - 6}" text-anchor="${k === 0 ? 'start' : k === ticks.length - 1 ? 'end' : 'middle'}">${f.pct(v)}</text>`).join('');
    return `<svg class="sens" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t.decides)}">
<line class="ref" x1="${x(threshold)}" x2="${x(threshold)}" y1="${Top + 26}" y2="${H - 22}"/>${rows}${axis}</svg>`;
  }

  // The numbers of one run. `results` per scenario: { business, ladder, sensitivity }.
  function numbers(run, results, f, simulated) {
    const { t } = f;
    const names = Object.keys(results);
    const cls = n => `s${names.indexOf(n) + 1}`;
    const main = likely(names);
    const legend = names.map(n => {
      const b = results[n].business.breakeven_month;
      return `<li><span class="key ${cls(n)}"></span>${esc(n)}: ${b ? `${t.breakeven} ${b}` : t.never}</li>`;
    }).join('');
    const cumulative = lineChart({
      kind: 'cumulative', t, yFormat: f.short, aria: t.cumulative,
      series: names.map(n => ({ name: n, cls: cls(n), values: results[n].business.months.map(m => m.cumulative), marker: results[n].business.breakeven_month })),
    });
    const steps = results[main].ladder;
    const refs = [{ y: steps[2].customers_needed, label: `${t.refProfit}: ${steps[2].customers_needed}` }]
      .concat(steps[3].reason === 'no goal' ? [] : [{ y: steps[3].customers_needed, label: `${t.refGoal}: ${steps[3].customers_needed}` }])
      .filter(r => typeof r.y === 'number');
    const customers = lineChart({
      kind: 'customers', t, yFormat: f.num, aria: t.customers, refs,
      series: names.map(n => ({ name: n, cls: cls(n), values: results[n].business.months.map(m => m.active) })),
    });
    const ladder = `<div class="scroll"><table class="ladder"><thead><tr><th></th>${names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${
      steps.map((s, i) => `<tr><th>${t.steps[s.name] ?? esc(s.name)}</th>${names.map(n => `<td>${stepCell(results[n].ladder[i], f)}</td>`).join('')}</tr>`).join('')
    }</tbody></table></div>`;
    const table = `<details><summary>${t.table}</summary><table><thead><tr><th>${t.month}</th>${names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${
      results[names[0]].business.months.map((_, i) => `<tr><td>${i + 1}</td>${names.map(n => { const m = results[n].business.months[i]; return `<td>${m ? `${esc(f.money(m.cumulative))} <span class="muted">· ${f.num(Math.round(m.active))}</span>` : t.none}</td>`; }).join('')}</tr>`).join('')
    }</tbody></table></details>`;
    const sens = results[main].sensitivity ?? [];
    return `${simulated ? `<p class="badge">${t.simulated}</p>` : ''}
<h3>${t.cumulative}</h3><p class="sub">${t.cumulativeSub}</p><ul class="legend">${legend}</ul>${cumulative}
<h3>${t.customers}</h3><p class="sub">${t.customersSub} (${esc(main)})</p>${customers}${table}
<h3>${t.ladder}</h3>${ladder}
${sens.length ? `<h3>${t.decides}</h3><p class="sub">${t.decidesSub} (${esc(main)})</p>${sensitivityChart(sens, steps[0].threshold, run, f)}` : ''}`;
  }

  return { T, esc, formats, numbers };
}

// Markdown → HTML for the written report: headings, paragraphs, nested lists, tables,
// bold, italic, code and links. Everything is escaped first; links accept only http(s),
// mailto and relative paths.
export function markdown(md) {
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*((?:[^*]|\*[^*]+\*)+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, text, href) => (/^(https?:|mailto:|[^:]+$)/.test(href) ? `<a href="${href}">${text}</a>` : text));
  const lines = md.replace(/\r/g, '').split('\n');
  const out = [];
  let para = [], lists = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const closeLists = (depth = -1) => { while (lists.length && lists[lists.length - 1].indent > depth) out.push(`</li></${lists.pop().tag}>`); };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '<!-- charts -->') { flushPara(); closeLists(); out.push('<!-- charts -->'); continue; }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) { flushPara(); closeLists(); out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (/^\s*\|.*\|\s*$/.test(line) && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1] ?? '')) {
      flushPara(); closeLists();
      const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));
      const head = cells(line);
      i++;
      const body = [];
      while (i + 1 < lines.length && /^\s*\|.*\|\s*$/.test(lines[i + 1])) body.push(cells(lines[++i]));
      out.push(`<div class="scroll"><table><thead><tr>${head.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const li = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (li) {
      flushPara();
      const indent = li[1].length, tag = /\d/.test(li[2]) ? 'ol' : 'ul';
      closeLists(indent);
      const top = lists[lists.length - 1];
      if (top && top.indent === indent) out.push('</li><li>');
      else { lists.push({ indent, tag }); out.push(`<${tag}><li>`); }
      out.push(inline(li[3]));
      continue;
    }
    if (!line.trim()) { flushPara(); continue; }
    if (lists.length && /^\s+/.test(line)) { out.push(' ' + inline(line.trim())); continue; }
    closeLists();
    para.push(line.trim());
  }
  flushPara(); closeLists();
  return out.join('\n');
}

const json = x => JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// runs: [{ name, product, currency, plans, scenarios: {name: plain premises}, results: {name: {business, ladder, sensitivity}}, sensPaths: {name: [paths]} }]
export function renderPage({ lang = 'en', runs, report = '' }) {
  const V = view();
  const f0 = V.formats(lang, runs[0].currency);
  const { t } = f0;
  const title = runs[0].product;
  const sections = runs.map((run, i) => {
    const f = V.formats(lang, run.currency);
    const controls = run.plans.map(plan => {
      const step = plan.price >= 100 ? 1 : plan.price >= 10 ? 0.1 : 0.01;
      return `<label class="price">${t.price} ${V.esc(plan.id)} <input type="number" data-plan="${V.esc(plan.id)}" value="${plan.price}" min="0" step="${step}"><input type="range" data-plan="${V.esc(plan.id)}" value="${plan.price}" min="${Math.round(plan.price * 0.5 / step) * step}" max="${Math.round(plan.price * 2 / step) * step}" step="${step}" aria-label="${t.price} ${V.esc(plan.id)}"></label>`;
    }).join('');
    return `<section class="run" data-run="${i}"><h2>${V.esc(run.name)}</h2>
<div class="controls">${controls}<button type="button" class="reset" hidden>${t.reset}</button></div>
<div class="numbers">${V.numbers(run, run.results, f, false)}</div></section>`;
  }).join('\n');
  const tabs = runs.length > 1
    ? `<nav class="tabs" role="tablist" aria-label="${t.runs}">${runs.map((r, i) => `<button type="button" role="tab" data-run="${i}" aria-selected="${i === 0}">${V.esc(r.name)}</button>`).join('')}</nav>` : '';
  const body = report ? markdown(report) : '';
  // The numbers go where the report says <!-- charts -->, else after its first section.
  const numbersBlock = `<div class="numbers-block">${tabs}${sections}</div>`;
  let page;
  if (body.includes('<!-- charts -->')) page = body.replace('<!-- charts -->', () => numbersBlock);
  else {
    const cut = body.indexOf('<h2', body.indexOf('<h2') + 1);
    page = cut > 0 ? body.slice(0, cut) + numbersBlock + body.slice(cut) : `${body}${numbersBlock}`;
  }
  if (!report) page = `<h1>${V.esc(title)}</h1>${numbersBlock}`;
  const data = { lang, runs: runs.map(r => ({ currency: r.currency, plans: r.plans, scenarios: r.scenarios, results: r.results, sensPaths: r.sensPaths })) };

  return `<!DOCTYPE html>
<html lang="${lang === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${V.esc(title)}</title>
<style>
:root { color-scheme: light; --surface: #ffffff; --plane: #f9f9f9; --text: #191919; --muted: #666666; --grid: #e7e7e7; --axis: #c2c2c2; --border: rgba(11,11,11,0.10);
  --s1: #257de0; --s2: #f47230; --s3: #00b894; --ok: #006c10; --bad: #dc3c3d; }
@media (prefers-color-scheme: dark) { :root { color-scheme: dark; --surface: #191919; --plane: #0b0b0b; --text: #efefef; --muted: #9c9c9c; --grid: #303030; --axis: #474747; --border: rgba(255,255,255,0.10);
  --s1: #338ced; --s2: #e76624; --s3: #00a888; --ok: #53c556; --bad: #eb6263; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--plane); color: var(--text); font: 16px/1.6 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 820px; margin: 0 auto; padding: 40px 24px 80px; }
h1 { font-size: 28px; line-height: 1.25; margin: 0 0 16px; } h2 { font-size: 21px; margin: 48px 0 12px; } h3 { font-size: 17px; margin: 32px 0 4px; } h4 { font-size: 15px; margin: 24px 0 4px; }
p, li { max-width: 68ch; overflow-wrap: anywhere; } h1, h2, h3, h4 { overflow-wrap: anywhere; } ul, ol { padding-left: 22px; } li { margin: 2px 0; }
a { color: var(--s1); } code { font-size: 0.9em; background: var(--surface); border: 1px solid var(--border); border-radius: 4px; padding: 0 4px; }
.sub, .muted { color: var(--muted); } .sub { margin: 0 0 12px; font-size: 14px; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; width: 100%; font-size: 14px; margin: 8px 0; } td, th { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid var(--grid); overflow-wrap: normal; word-break: normal; hyphens: none; }
th { color: var(--muted); font-weight: 500; } td { font-variant-numeric: tabular-nums; }
.numbers-block { margin: 32px 0; } .run { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 4px 24px 24px; margin: 16px 0; }
.run h2 { margin-top: 20px; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; } .tabs button { font: inherit; font-size: 14px; padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; }
.tabs button[aria-selected="true"] { background: var(--text); color: var(--surface); }
.controls { display: flex; gap: 12px 24px; flex-wrap: wrap; align-items: center; margin: 8px 0 4px; font-size: 14px; }
.price { display: flex; gap: 8px; align-items: center; } .price input[type=number] { width: 96px; font: inherit; padding: 4px 6px; border: 1px solid var(--axis); border-radius: 6px; background: var(--surface); color: var(--text); }
.price input[type=range] { width: 140px; accent-color: var(--s1); }
.reset { font: inherit; font-size: 14px; border: 0; background: none; color: var(--s1); cursor: pointer; text-decoration: underline; }
.badge { display: inline-block; font-size: 13px; padding: 2px 10px; border-radius: 999px; border: 1px solid var(--axis); color: var(--muted); margin: 12px 0 0; }
svg { width: 100%; height: auto; display: block; overflow: hidden; touch-action: pan-y; }
.grid { stroke: var(--grid); stroke-width: 1; } .zero { stroke: var(--axis); stroke-width: 1; } .ref { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 0; opacity: 0.6; }
.tick, .end, .label { fill: var(--muted); font-size: 12px; font-variant-numeric: tabular-nums; } .end, .label { fill: var(--text); }
.line { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; } .line.s1 { stroke: var(--s1); } .line.s2 { stroke: var(--s2); } .line.s3 { stroke: var(--s3); }
.mark { stroke: var(--surface); stroke-width: 2; } .mark.s1 { fill: var(--s1); } .mark.s2 { fill: var(--s2); } .mark.s3 { fill: var(--s3); }
.xhair { stroke: var(--muted); stroke-width: 1; }
.range { fill: var(--s1); opacity: 0.85; } .base { stroke: var(--text); stroke-width: 2; } .bar-row:hover .range, .bar-row:focus .range { opacity: 1; }
ul.legend { list-style: none; padding: 0; display: flex; gap: 4px 20px; flex-wrap: wrap; margin: 0 0 8px; font-size: 14px; }
.key { display: inline-block; width: 14px; height: 2px; border-radius: 1px; margin-right: 6px; vertical-align: middle; } .key.s1 { background: var(--s1); } .key.s2 { background: var(--s2); } .key.s3 { background: var(--s3); }
.ok { color: var(--ok); font-weight: 600; } .bad { color: var(--bad); font-weight: 600; }
.ladder th:first-child { width: 30%; }
details { margin: 8px 0; font-size: 14px; } summary { cursor: pointer; color: var(--muted); }
.tip { position: fixed; pointer-events: none; z-index: 10; background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 13px; box-shadow: 0 4px 16px rgba(0,0,0,0.12); min-width: 160px; }
.tip .row { display: flex; align-items: center; gap: 8px; } .tip strong { font-variant-numeric: tabular-nums; } .tip .k { width: 12px; height: 2px; display: inline-block; }
.tip .head { color: var(--muted); margin-bottom: 4px; }
@media (max-width: 600px) { main { padding: 24px 16px 64px; } .run { padding: 4px 14px 16px; } .tick, .end, .label { font-size: 20px; } .sens .tick, .sens .label { font-size: 24px; } }
@media print { .controls, .tabs, .tip { display: none; } .run { display: block !important; } }
</style></head><body><main>
${page}
</main>
<div class="tip" hidden></div>
<script>
(() => {
${MODEL_SRC}
const V = (${view.toString()})();
const DATA = ${json(data)};
const tip = document.querySelector('.tip');
const state = DATA.runs.map(r => ({ results: r.results, simulated: false }));

function compute(i, prices) {
  const r = DATA.runs[i], out = {};
  for (const [name, p0] of Object.entries(r.scenarios)) {
    const p = structuredClone(p0);
    for (const plan of p.plans) if (prices[plan.id] !== undefined) plan.price = prices[plan.id];
    const unit = unitEconomics(p), business = simulateBusiness(p);
    out[name] = { business, ladder: ladder(p, unit, business), sensitivity: sensitivity(p, r.sensPaths[name] || []).slice(0, 5) };
  }
  return out;
}

function draw(i) {
  const section = document.querySelector('.run[data-run="' + i + '"]');
  const f = V.formats(DATA.lang, DATA.runs[i].currency);
  section.querySelector('.numbers').innerHTML = V.numbers(DATA.runs[i], state[i].results, f, state[i].simulated);
  section.querySelector('.reset').hidden = !state[i].simulated;
  hover(section, i);
}

function hover(section, i) {
  const f = V.formats(DATA.lang, DATA.runs[i].currency);
  for (const svg of section.querySelectorAll('svg.chart')) {
    const L = +svg.dataset.l, W = +svg.dataset.w, N = +svg.dataset.n, kind = svg.dataset.kind;
    const hair = svg.querySelector('.xhair');
    let month = null;
    const show = (m, cx, cy) => {
      month = Math.min(Math.max(m, 1), N);
      const x = L + (N === 1 ? 0 : (month - 1) / (N - 1) * W);
      hair.setAttribute('x1', x); hair.setAttribute('x2', x); hair.setAttribute('visibility', 'visible');
      const names = Object.keys(state[i].results);
      tip.replaceChildren();
      const head = document.createElement('div'); head.className = 'head'; head.textContent = f.t.month + ' ' + month; tip.append(head);
      names.forEach((n, k) => {
        const mo = state[i].results[n].business.months[month - 1]; if (!mo) return;
        const row = document.createElement('div'); row.className = 'row';
        const key = document.createElement('span'); key.className = 'k'; key.style.background = 'var(--s' + (k + 1) + ')';
        const val = document.createElement('strong');
        val.textContent = kind === 'cumulative' ? f.money(mo.cumulative) : f.num(Math.round(mo.active));
        const label = document.createElement('span'); label.className = 'muted';
        label.textContent = n + (kind === 'cumulative' ? ' · ' + f.t.profit + ' ' + f.money(mo.net) : ' ' + f.t.active);
        row.append(key, val, label); tip.append(row);
      });
      tip.hidden = false;
      const box = tip.getBoundingClientRect();
      tip.style.left = Math.min(cx + 14, innerWidth - box.width - 8) + 'px';
      tip.style.top = Math.max(cy - box.height - 14, 8) + 'px';
    };
    const hide = () => { tip.hidden = true; hair.setAttribute('visibility', 'hidden'); };
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), scale = svg.viewBox.baseVal.width / r.width;
      const px = (e.clientX - r.left) * scale;
      show(Math.round((px - L) / W * (N - 1)) + 1, e.clientX, e.clientY);
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      show((month ?? 0) + (e.key === 'ArrowRight' ? 1 : -1), r.left + r.width / 2, r.top + 40);
    });
  }
}

document.querySelectorAll('.run').forEach(section => {
  const i = +section.dataset.run;
  const prices = {};
  const inputs = section.querySelectorAll('.controls input');
  inputs.forEach(input => input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    if (!(v >= 0)) return;
    inputs.forEach(o => { if (o !== input && o.dataset.plan === input.dataset.plan) o.value = v; });
    prices[input.dataset.plan] = v;
    state[i] = { results: compute(i, prices), simulated: true };
    draw(i);
  }));
  section.querySelector('.reset').addEventListener('click', () => {
    for (const k of Object.keys(prices)) delete prices[k];
    inputs.forEach(input => { input.value = DATA.runs[i].plans.find(p => p.id === input.dataset.plan).price; });
    state[i] = { results: DATA.runs[i].results, simulated: false };
    draw(i);
  });
  hover(section, i);
});

const tabs = document.querySelectorAll('.tabs button');
const select = i => {
  tabs.forEach(b => b.setAttribute('aria-selected', String(+b.dataset.run === i)));
  document.querySelectorAll('.run').forEach(s => { s.hidden = +s.dataset.run !== i; });
};
tabs.forEach(b => b.addEventListener('click', () => select(+b.dataset.run)));
if (tabs.length) select(0);
})();
</script>
</body></html>
`;
}
