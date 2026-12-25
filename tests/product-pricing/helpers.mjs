import { readFileSync } from 'node:fs';
const url = new URL('../../skills/product-pricing/premises.example.json', import.meta.url);
export const examplePath = url.pathname;
export const example = () => JSON.parse(readFileSync(url, 'utf8'));
export const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
import { loadPremises } from '../../skills/product-pricing/premises.mjs';
const P = (v) => ({ v, src: 'estimado' });
// Builds one scenario's plain premises from the example, after `edit(raw)` changes the raw JSON.
export function scenario(edit = () => {}, name = 'provavel') {
  const raw = example(); edit(raw, P);
  return loadPremises(raw).scenarios[name];
}
export const oneTime = (raw, P) => {
  raw.plans = [{ id: 'pro', model: 'one_time', share: P(1), price: P(429),
    update_window_months: P(12), renewal_price: P(200), renewal_rate: P(0.5) }];
  raw.costs.variable_per_unit = P(0);
  raw.costs.support_hours_per_customer_month = P(0.05);
};
