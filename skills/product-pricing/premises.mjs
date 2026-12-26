// Loads a premises file: checks that every number says where it came from,
// replaces each { v, src, ref } with its number and builds one premise set per scenario.

// informado: told by the owner (a bill, a contract), not measured in the product.
const SOURCES = ['medido', 'informado', 'benchmark', 'estimado'];
const STRING_KEYS = ['product', 'run', 'currency', 'lang', 'id', 'model'];
const PLAIN_NUMBER_KEYS = ['horizon_months', 'update_window_months'];
const MODELS = ['subscription', 'one_time'];
const MAX_SCENARIOS = 3;
const REQUIRED = [
  'costs.tax_pct', 'costs.payment_fee_pct', 'costs.payment_fee_fixed', 'costs.variable_per_unit',
  'costs.units_per_customer_month', 'costs.support_hours_per_customer_month', 'costs.support_hourly_rate',
  'costs.fixed_monthly', 'acquisition.cac', 'churn_monthly',
];

export class PremiseError extends Error {
  constructor(path, message) {
    super(`premise error at ${path}: ${message}`);
    this.path = path;
  }
}

const SYMBOLS = { 'R$': 'BRL', 'US$': 'USD', '€': 'EUR', '£': 'GBP' };

// Accepts an ISO code (BRL, usd) or a common symbol (R$, US$, €); returns the ISO code.
function currencyCode(given = 'BRL') {
  const code = SYMBOLS[String(given).trim()] ?? String(given).trim().toUpperCase();
  try { if (/^[A-Z]{3}$/.test(code)) { new Intl.NumberFormat('en', { style: 'currency', currency: code }); return code; } } catch {}
  throw new PremiseError('currency', `unknown currency "${given}": use an ISO code such as BRL, USD or EUR`);
}

const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const isPremise = x => isObject(x) && ('v' in x || 'src' in x);

function unwrap(node, path, sources, key = '') {
  if (isPremise(node)) {
    if (typeof node.v !== 'number' || !Number.isFinite(node.v)) throw new PremiseError(path, 'v must be a number');
    if (!SOURCES.includes(node.src)) throw new PremiseError(path, `src must be one of ${SOURCES.join(', ')}`);
    sources.push({ path, v: node.v, src: node.src, ref: node.ref ?? null });
    return node.v;
  }
  // The amounts offered to the owner as monthly goals: product decisions, written as plain numbers.
  if (key === 'reference_goals') {
    if (!Array.isArray(node) || !node.every(x => typeof x === 'number' && Number.isFinite(x) && x >= 0)) throw new PremiseError(path, 'reference_goals must be a list of plain numbers');
    return node;
  }
  // Fixed costs item by item, as the owner listed them: each one a premise with a name.
  if (key === 'fixed_items') {
    if (!Array.isArray(node)) throw new PremiseError(path, 'fixed_items must be a list');
    return node.map((item, i) => {
      if (!isObject(item) || typeof item.name !== 'string' || !item.name.trim()) throw new PremiseError(`${path}[${i}]`, 'each fixed item needs a name');
      const { name, ...premise } = item;
      if (!isPremise(premise)) throw new PremiseError(`${path}[${i}]`, 'each fixed item needs { "v": <number>, "src": … }');
      const v = unwrap(premise, `${path}[${i}]`, sources);
      sources[sources.length - 1].name = name;
      return { name, v };
    });
  }
  // Which plans offer the founder price: plan ids, plain strings.
  if (key === 'founder_plans') {
    if (!Array.isArray(node) || !node.every(x => typeof x === 'string')) throw new PremiseError(path, 'founder_plans must be a list of plan ids');
    return node;
  }
  if (Array.isArray(node)) return node.map((x, i) => unwrap(x, `${path}[${i}]`, sources));
  if (isObject(node)) {
    const out = {};
    for (const [k, x] of Object.entries(node)) out[k] = unwrap(x, path ? `${path}.${k}` : k, sources, k);
    return out;
  }
  if (typeof node === 'number' && PLAIN_NUMBER_KEYS.includes(key)) return node;
  if (typeof node === 'string' && STRING_KEYS.includes(key)) return node;
  if (node === null || node === undefined) return node;
  throw new PremiseError(path, `a number must be written as { "v": <number>, "src": ${SOURCES.map(x => `"${x}"`).join(' | ')} }`);
}

const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const isNum = x => typeof x === 'number' && Number.isFinite(x);

// Checks one set of plain premises; `prefix` is put in front of every path it reports.
function check(p, prefix, { needsVolume }) {
  const at = path => prefix + path;
  if (!Array.isArray(p.plans) || p.plans.length === 0) throw new PremiseError(at('plans'), 'at least one plan is required');
  p.plans.forEach((plan, i) => {
    if (!MODELS.includes(plan.model)) throw new PremiseError(at(`plans[${i}].model`), `model must be one of ${MODELS.join(', ')}`);
    for (const k of ['price', 'share'].concat(plan.model === 'one_time' ? ['update_window_months'] : [])) {
      if (!isNum(plan[k])) throw new PremiseError(at(`plans[${i}].${k}`), 'required number is missing');
    }
    if (plan.seats_per_customer !== undefined && !(plan.seats_per_customer > 0)) throw new PremiseError(at(`plans[${i}].seats_per_customer`), 'seats per customer must be more than 0');
    if (plan.setup_fee !== undefined && !(plan.setup_fee >= 0)) throw new PremiseError(at(`plans[${i}].setup_fee`), 'setup fee must be 0 or more');
  });
  const shareSum = p.plans.reduce((s, plan) => s + plan.share, 0);
  if (Math.abs(shareSum - 1) > 0.01) throw new PremiseError(at('plans'), `plan shares must sum to 1 (got ${shareSum})`);
  for (const path of REQUIRED) if (!isNum(get(p, path))) throw new PremiseError(at(path), 'required number is missing');
  const a = p.acquisition;
  if ((a.founder_spots ?? 0) > 0 && !isNum(a.founder_price)) throw new PremiseError(at('acquisition.founder_price'), 'founder spots need a founder price');
  if (a.founder_plans) {
    const ids = p.plans.map(plan => plan.id);
    const unknown = a.founder_plans.filter(id => !ids.includes(id));
    if (unknown.length) throw new PremiseError(at('acquisition.founder_plans'), `unknown plan id: ${unknown.join(', ')}`);
  }
  if ((a.referrals_per_customer ?? 0) > 0) {
    for (const k of ['referral_discount_pct', 'referral_cap_pct']) if (!isNum(a[k])) throw new PremiseError(at(`acquisition.${k}`), 'referrals need a discount and a cap');
  }
  if (needsVolume && !isNum(p.new_customers_per_month)) throw new PremiseError(at('new_customers_per_month'), 'each scenario needs new_customers_per_month');
}

// Fixed costs given item by item add up to fixed_monthly.
function withFixed(p, prefix) {
  const items = p.costs?.fixed_items;
  if (!items) return p;
  if (p.costs.fixed_monthly !== undefined) throw new PremiseError(prefix + 'costs.fixed_items', 'give fixed_items or fixed_monthly, not both');
  p.costs.fixed_monthly = items.reduce((sum, item) => sum + item.v, 0);
  return p;
}

// What the product must leave per month. Optional; older premises gave the owner's living cost.
function withGoal(p) {
  if (p.goal_monthly === undefined && isNum(p.owner?.living_cost_monthly)) p.goal_monthly = p.owner.living_cost_monthly;
  return p;
}

function merge(base, over) {
  if (!isObject(base) || !isObject(over)) return over;
  const out = { ...base };
  for (const [k, x] of Object.entries(over)) out[k] = k in base ? merge(base[k], x) : x;
  return out;
}

export function loadPremises(raw) {
  if (!isObject(raw)) throw new PremiseError('(root)', 'premises must be a JSON object');
  const currency = currencyCode(raw.currency ?? undefined);
  const sources = [];
  const { scenarios: rawScenarios, ...rest } = raw;
  const base = unwrap(rest, '', sources);

  if (!isObject(base.acquisition)) base.acquisition = {};
  const rawFixed = isObject(base.costs) && base.costs.fixed_items ? structuredClone(base.costs) : null;
  withFixed(base, '');
  check(base, '', { needsVolume: false });

  if (!isObject(rawScenarios) || Object.keys(rawScenarios).length === 0) throw new PremiseError('scenarios', 'at least one scenario is required');
  if (Object.keys(rawScenarios).length > MAX_SCENARIOS) throw new PremiseError('scenarios', `at most ${MAX_SCENARIOS} scenarios (pessimista, provavel, otimista)`);
  const scenarios = {};
  for (const [name, over] of Object.entries(rawScenarios)) {
    if (!isObject(over)) throw new PremiseError(`scenarios.${name}`, 'a scenario must be an object');
    const plain = unwrap(over, `scenarios.${name}`, sources);
    // A scenario that lists its own fixed items replaces the base list.
    const merged = merge(rawFixed ? { ...base, costs: structuredClone(rawFixed) } : base, plain);
    if (plain.costs?.fixed_items) merged.costs.fixed_items = plain.costs.fixed_items;
    // …and a scenario that gives fixed_monthly replaces the list with that total.
    else if (plain.costs?.fixed_monthly !== undefined) delete merged.costs.fixed_items;
    scenarios[name] = withGoal(withFixed(merged, `scenarios.${name}.`));
    check(scenarios[name], `scenarios.${name}.`, { needsVolume: true });
  }
  return { base, scenarios, sources, currency };
}
