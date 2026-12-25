import { readFileSync } from 'node:fs';
const url = new URL('../../skills/product-pricing/premises.example.json', import.meta.url);
export const examplePath = url.pathname;
export const example = () => JSON.parse(readFileSync(url, 'utf8'));
export const close = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
