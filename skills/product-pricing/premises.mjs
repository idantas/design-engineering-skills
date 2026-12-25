// Loads a premises file: checks that every number says where it came from,
// replaces each { v, src, ref } with its number and builds one premise set per scenario.

const SOURCES = ['medido', 'benchmark', 'estimado'];

export class PremiseError extends Error {
  constructor(path, message) {
    super(`premise error at ${path}: ${message}`);
    this.path = path;
  }
}

const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const isPremise = x => isObject(x) && ('v' in x || 'src' in x);

function unwrap(node, path, sources) {
  if (isPremise(node)) {
    if (typeof node.v !== 'number' || !Number.isFinite(node.v)) throw new PremiseError(path, 'v must be a number');
    if (!SOURCES.includes(node.src)) throw new PremiseError(path, `src must be one of ${SOURCES.join(', ')}`);
    sources.push({ path, v: node.v, src: node.src, ref: node.ref ?? null });
    return node.v;
  }
  if (Array.isArray(node)) return node.map((x, i) => unwrap(x, `${path}[${i}]`, sources));
  if (isObject(node)) {
    const out = {};
    for (const [k, x] of Object.entries(node)) out[k] = unwrap(x, path ? `${path}.${k}` : k, sources);
    return out;
  }
  return node;
}

function merge(base, over) {
  if (!isObject(base) || !isObject(over)) return over;
  const out = { ...base };
  for (const [k, x] of Object.entries(over)) out[k] = k in base ? merge(base[k], x) : x;
  return out;
}

export function loadPremises(raw) {
  if (!isObject(raw)) throw new PremiseError('(root)', 'premises must be a JSON object');
  const sources = [];
  const { scenarios: rawScenarios, ...rest } = raw;
  const base = unwrap(rest, '', sources);

  if (!Array.isArray(base.plans) || base.plans.length === 0) throw new PremiseError('plans', 'at least one plan is required');
  const shareSum = base.plans.reduce((s, p) => s + (p.share ?? 0), 0);
  if (Math.abs(shareSum - 1) > 0.01) throw new PremiseError('plans', `plan shares must sum to 1 (got ${shareSum})`);

  if (!isObject(rawScenarios) || Object.keys(rawScenarios).length === 0) throw new PremiseError('scenarios', 'at least one scenario is required');
  const scenarios = {};
  for (const [name, over] of Object.entries(rawScenarios)) {
    const plain = unwrap(over, `scenarios.${name}`, sources);
    if (typeof plain.new_customers_per_month !== 'number') {
      throw new PremiseError(`scenarios.${name}.new_customers_per_month`, 'each scenario needs new_customers_per_month');
    }
    scenarios[name] = merge(base, plain);
  }
  return { base, scenarios, sources };
}
