// Static payback page: cumulative result per scenario, the ladder, and a table view.
// Inline SVG, no scripts, no external requests. Native <title> tooltips on every point.

const T = {
  en: { title: 'Payback', sub: 'Cumulative result per month (owner payback)', month: 'Month', breakeven: 'pays back in month',
    never: 'does not pay back in the horizon', ladder: 'Profitability ladder', step: 'Step', pass: 'Passes', value: 'Value',
    customers: 'Customers needed', reached: 'Reached in month', yes: 'yes', no: 'no', table: 'Cumulative result by month',
    names: { gross_margin: '1. Gross margin', cac_payback: '2. CAC payback (months)', pays_monthly: '3. Monthly profit ≥ 0', goal: '4. Reaches the monthly goal' }, noGoal: 'no goal; customers for', lastProfit: 'profit in the last month' },
  pt: { title: 'Payback', sub: 'Resultado acumulado por mês (payback do dono)', month: 'Mês', breakeven: 'se paga no mês',
    never: 'não se paga no horizonte', ladder: 'Escada de rentabilidade', step: 'Degrau', pass: 'Passa', value: 'Valor',
    customers: 'Clientes necessários', reached: 'Chega no mês', yes: 'sim', no: 'não', table: 'Resultado acumulado por mês',
    names: { gross_margin: '1. Margem bruta', cac_payback: '2. Payback do CAC (meses)', pays_monthly: '3. Lucro no mês ≥ 0', goal: '4. Deixa a meta mensal' }, noGoal: 'sem meta; clientes para', lastProfit: 'lucro do último mês' },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function niceTicks(min, max, count = 5) {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(s => s >= raw);
  const ticks = [];
  for (let v = Math.floor(min / step) * step; v <= max + step / 2; v += step) ticks.push(Math.round(v / step) * step);
  return ticks;
}

export function renderHtml({ product, currency = 'BRL', lang = 'en', scenarios }) {
  const t = T[lang] ?? T.en;
  const locale = lang === 'pt' ? 'pt-BR' : 'en-US';
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 });
  const num = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const names = Object.keys(scenarios);

  const W = 760, H = 380, L = 84, R = 110, Top = 20, B = 40;
  const all = names.flatMap(n => scenarios[n].business.months.map(m => m.cumulative)).concat(0);
  const ticks = niceTicks(Math.min(...all), Math.max(...all));
  const yMin = ticks[0], yMax = ticks[ticks.length - 1];
  const horizon = Math.max(...names.map(n => scenarios[n].business.months.length));
  const x = m => L + (horizon === 1 ? 0 : ((m - 1) / (horizon - 1)) * (W - L - R));
  const y = v => Top + (1 - (v - yMin) / (yMax - yMin)) * (H - Top - B);

  const grid = ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${esc(money.format(v))}</text>`).join('');
  const xTicks = Array.from({ length: horizon }, (_, i) => i + 1)
    .filter(m => horizon <= 12 || m % Math.ceil(horizon / 12) === 0 || m === 1)
    .map(m => `<text class="tick" x="${x(m)}" y="${H - B + 18}" text-anchor="middle">${m}</text>`).join('');

  const series = names.map((n, i) => {
    const { months, breakeven_month } = scenarios[n].business;
    const d = months.map((m, j) => `${j ? 'L' : 'M'}${x(m.m).toFixed(1)},${y(m.cumulative).toFixed(1)}`).join(' ');
    const last = months[months.length - 1];
    const hits = months.map(m => `<circle class="hit" cx="${x(m.m)}" cy="${y(m.cumulative)}" r="10"><title>${esc(n)} · ${t.month} ${m.m}: ${esc(money.format(m.cumulative))}</title></circle>`).join('');
    const marker = breakeven_month
      ? `<circle class="mark s${i + 1}" cx="${x(breakeven_month)}" cy="${y(months[breakeven_month - 1].cumulative)}" r="5"><title>${esc(n)}: ${t.breakeven} ${breakeven_month}</title></circle>`
      : '';
    return `<path class="line s${i + 1}" d="${d}"/>${marker}<text class="end" x="${x(last.m) + 8}" y="${y(last.cumulative) + 4}">${esc(n)}</text>${hits}`;
  }).join('');

  const legend = names.map((n, i) => {
    const b = scenarios[n].business.breakeven_month;
    return `<li><span class="key s${i + 1}"></span>${esc(n)}: ${b ? `${t.breakeven} ${b}` : t.never}</li>`;
  }).join('');

  const fmt = s => s.name === 'gross_margin' ? `${num.format(s.value * 100)}%` : s.name === 'cac_payback' ? (s.value ?? '—') : esc(money.format(s.value));
  const ladders = names.map(n => `<h3>${esc(n)}</h3><table><thead><tr><th>${t.step}</th><th>${t.pass}</th><th>${t.value}</th><th>${t.customers}</th><th>${t.reached}</th></tr></thead><tbody>${
    scenarios[n].ladder.map(s => `<tr><td>${t.names[s.name] ?? esc(s.name)}</td><td>${s.reason === 'no goal' ? '—' : s.pass ? t.yes : t.no}</td><td>${fmt(s)}</td><td>${s.references ? `${t.noGoal} ${s.references.map(r => `${esc(money.format(r.goal))}: ${r.customers_needed ?? '—'}`).join(' · ')} (${t.lastProfit}: ${esc(money.format(s.profit_last_month))})` : s.customers_needed ?? (s.reason ? esc(s.reason) : '—')}</td><td>${s.reached_month ?? '—'}</td></tr>`).join('')
  }</tbody></table>`).join('');

  const rows = Array.from({ length: horizon }, (_, i) => `<tr><td>${i + 1}</td>${names.map(n => `<td>${esc(money.format(scenarios[n].business.months[i]?.cumulative ?? 0))}</td>`).join('')}</tr>`).join('');

  return `<!DOCTYPE html>
<html lang="${lang === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(product)} · ${t.title}</title>
<style>
:root { --surface: #ffffff; --text: #191919; --muted: #666666; --grid: #e6e6e6; --s1: #257de0; --s2: #f47230; --s3: #00b894; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { --surface: #191919; --text: #efefef; --muted: #9c9c9c; --grid: #333333; --s1: #338ced; --s2: #e76624; --s3: #00a888; } }
body { margin: 0; padding: 32px; background: var(--surface); color: var(--text); font: 15px/1.5 system-ui, sans-serif; max-width: 860px; }
h1 { font-size: 22px; margin: 0; } h2 { font-size: 17px; margin: 32px 0 8px; } h3 { font-size: 15px; margin: 16px 0 4px; }
.sub { color: var(--muted); margin: 4px 0 16px; }
svg { width: 100%; height: auto; display: block; }
.grid { stroke: var(--grid); stroke-width: 1; } .zero { stroke: var(--muted); stroke-width: 1.5; }
.tick, .end { fill: var(--muted); font-size: 12px; } .end { fill: var(--text); }
.line { fill: none; stroke-width: 2; stroke-linejoin: round; } .line.s1 { stroke: var(--s1); } .line.s2 { stroke: var(--s2); } .line.s3 { stroke: var(--s3); }
.mark { stroke: var(--surface); stroke-width: 2; } .mark.s1 { fill: var(--s1); } .mark.s2 { fill: var(--s2); } .mark.s3 { fill: var(--s3); }
.hit { fill: transparent; }
ul.legend { list-style: none; padding: 0; display: flex; gap: 20px; flex-wrap: wrap; margin: 0 0 8px; }
.key { display: inline-block; width: 14px; height: 3px; border-radius: 2px; margin-right: 6px; vertical-align: middle; }
.key.s1 { background: var(--s1); } .key.s2 { background: var(--s2); } .key.s3 { background: var(--s3); }
table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid var(--grid); } th { color: var(--muted); font-weight: 500; }
</style></head><body>
<h1>${esc(product)}</h1>
<p class="sub">${t.sub}</p>
<ul class="legend">${legend}</ul>
<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(t.sub)}">
${grid}<line class="zero" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>${xTicks}
<text class="tick" x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">${t.month}</text>
${series}
</svg>
<h2>${t.ladder}</h2>${ladders}
<h2>${t.table}</h2>
<table><thead><tr><th>${t.month}</th>${names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
</body></html>
`;
}
