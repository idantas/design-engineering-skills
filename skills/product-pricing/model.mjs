// All the money math. Everything here is per customer-month unless the name says otherwise.

const MAX_PAYBACK_MONTHS = 60;
// Shown when the owner has no monthly goal yet, in the product's currency.
const REFERENCE_GOALS = [5000, 10000, 20000];

function discountFor(acq) {
  return Math.min((acq.referrals_per_customer ?? 0) * (acq.referral_discount_pct ?? 0), acq.referral_cap_pct ?? 0);
}

// Cost of serving one customer for one month, apart from payment fees.
function serviceCost(c) {
  return (c.variable_per_unit ?? 0) * (c.units_per_customer_month ?? 0)
    + (c.support_hours_per_customer_month ?? 0) * (c.support_hourly_rate ?? 0);
}

function fee(c, paid) {
  return paid * (c.payment_fee_pct ?? 0) + (c.payment_fee_fixed ?? 0);
}

// A plan may override any cost or acquisition field; a plan sold per seat multiplies the
// price and the per-seat serving cost (one payment per customer, so the fixed fee is not).
function terms(plan, p) {
  const c = { ...p.costs, ...(plan.costs ?? {}) };
  const a = { ...p.acquisition, ...(plan.acquisition ?? {}) };
  const seats = plan.seats_per_customer ?? 1;
  const churn = Math.min(Math.max(plan.churn_monthly ?? p.churn_monthly ?? 0, 0), 1);
  return { c, a, seats, churn, serve: serviceCost(c) * seats, discount: discountFor(a), free: a.free_months ?? 0, setup: plan.setup_fee ?? 0 };
}

// Share of month m that is paid: a trial ending inside a month leaves the rest of it paid.
function paidPart(m, free) {
  return Math.min(Math.max(m - free, 0), 1);
}

const founderPlans = p => p.acquisition.founder_plans ?? p.plans.map(plan => plan.id);

// One customer's cash, month by month, starting at month 1. Used for the CAC payback.
// The setup fee goes with the first payment, in the same charge.
function customerCash(plan, price, p) {
  const { c, seats, serve, discount, free, setup } = terms(plan, p);
  const paid = price * seats * (1 - discount);
  const cash = [];
  for (let m = 1; m <= MAX_PAYBACK_MONTHS; m++) {
    if (m <= free) { cash.push(-serve); continue; }
    const first = m === Math.floor(free) + 1;
    const recurring = plan.model === 'one_time' ? (first ? paid : 0) : paid * paidPart(m, free);
    const charge = recurring + (first ? setup : 0);
    cash.push(charge > 0 ? charge * (1 - c.tax_pct) - fee(c, charge) - serve : -serve);
  }
  return cash;
}

function unitFor(plan, price, p) {
  const { c, a, seats, serve, discount, churn } = terms(plan, p);
  const paid = price * seats * (1 - discount);
  const window = plan.model === 'one_time' ? (plan.update_window_months || 12) : 1;
  const net_revenue = paid * (1 - c.tax_pct) / window;
  const cogs = fee(c, paid) / window + serve;
  const contribution = net_revenue - cogs;
  const gross_margin_pct = net_revenue > 0 ? contribution / net_revenue : 0;

  // Churn at the end of each month: month i+1 counts only the share of customers still there.
  const stay = 1 - churn;
  let cac_payback_months = null, sum = 0;
  const cash = customerCash(plan, price, p);
  for (let i = 0; i < cash.length; i++) {
    sum += cash[i] * stay ** i;
    if (sum >= (a.cac ?? 0) && sum > 0) { cac_payback_months = i + 1; break; }
  }
  return { net_revenue, cogs, contribution, gross_margin_pct, cac_payback_months };
}

export function unitEconomics(p) {
  const out = {};
  const founder = (p.acquisition.founder_spots ?? 0) > 0;
  const eligible = founderPlans(p);
  for (const plan of p.plans) {
    out[plan.id] = {
      full: unitFor(plan, plan.price, p),
      founder: founder && eligible.includes(plan.id) ? unitFor(plan, p.acquisition.founder_price, p) : null,
    };
  }
  return out;
}

// The business month by month: cohorts arrive at the start of a month, churn at its end.
export function simulateBusiness(p) {
  const c = p.costs, a = p.acquisition;
  const horizon = p.horizon_months ?? 12;
  const eligible = founderPlans(p);
  const eligibleShare = p.plans.filter(plan => eligible.includes(plan.id)).reduce((s, plan) => s + plan.share, 0);
  const planTerms = new Map(p.plans.map(plan => [plan, terms(plan, p)]));
  let founderLeft = Math.max(a.founder_spots ?? 0, 0);
  const cohorts = [];
  const months = [];
  let cumulative = 0, breakeven_month = null, monthly_profit_month = null;

  for (let m = 1; m <= horizon; m++) {
    const total = Math.max(p.new_customers_per_month, 0);
    // Founder spots go only to the plans that offer them, in proportion to their share.
    const founders = eligibleShare > 0 ? Math.min(total * eligibleShare, founderLeft) : 0;
    founderLeft -= founders;
    let acquisition = 0;
    for (const plan of p.plans) {
      const newcomers = total * plan.share;
      const f = eligible.includes(plan.id) && eligibleShare > 0 ? founders * plan.share / eligibleShare : 0;
      if (f > 0) cohorts.push({ plan, price: a.founder_price, start: m, count: f });
      if (newcomers - f > 0) cohorts.push({ plan, price: plan.price, start: m, count: newcomers - f });
      acquisition += newcomers * (planTerms.get(plan).a.cac ?? 0);
    }

    let revenue = 0, costs = 0, active = 0;
    for (const k of cohorts) {
      const { c: kc, seats, serve, discount, free, setup } = planTerms.get(k.plan);
      const age = m - k.start + 1;
      active += k.count;
      costs += k.count * serve;
      let pays = 0;
      if (age > free) {
        const paid = k.price * seats * (1 - discount);
        const first = age === Math.floor(free) + 1;
        if (k.plan.model === 'one_time') {
          const window = k.plan.update_window_months || 12;
          if (first) pays = paid;
          else if (age > Math.floor(free) + 1 && (age - Math.floor(free) - 1) % window === 0) pays = (k.plan.renewal_price ?? 0) * seats * (1 - discount) * (k.plan.renewal_rate ?? 0);
        } else pays = paid * paidPart(age, free);
        if (first) pays += setup;
      }
      if (pays > 0) {
        revenue += k.count * pays * (1 - kc.tax_pct);
        costs += k.count * fee(kc, pays);
      }
    }
    costs += acquisition + (c.fixed_monthly ?? 0) + (m === 1 ? (c.initial_investment ?? 0) : 0);
    const net = revenue - costs;
    cumulative += net;
    months.push({ m, new: total, active, revenue, costs, net, cumulative });
    if (monthly_profit_month === null && net >= 0) monthly_profit_month = m;
    if (breakeven_month === null && cumulative >= 0) breakeven_month = m;
    for (const k of cohorts) k.count *= 1 - planTerms.get(k.plan).churn;
  }
  return { months, breakeven_month, monthly_profit_month };
}

// The profitability ladder (spec: "Escada de rentabilidade").
// Default thresholds: AI products 45% gross margin (ICONIQ, State of AI, Jul 2026),
// software without AI cost 76% (Benchmarkit, Jun 2026); CAC payback ≤ 12 months.
export function ladder(p, unit, business) {
  const t = p.thresholds ?? {};
  const hasAiCost = p.plans.some(plan => (terms(plan, p).c.variable_per_unit ?? 0) > 0);
  const marginMin = t.gross_margin_min ?? (hasAiCost ? 0.45 : 0.76);
  const paybackMax = t.cac_payback_max_months ?? 12;

  const avg = p.plans.reduce((s, plan) => s + plan.share * unit[plan.id].full.contribution, 0);
  const netRevenue = p.plans.reduce((s, plan) => s + plan.share * unit[plan.id].full.net_revenue, 0);
  const margin = netRevenue > 0 ? avg / netRevenue : 0;
  const paybacks = p.plans.map(plan => unit[plan.id].full.cac_payback_months);
  const worstPayback = paybacks.includes(null) ? null : Math.max(...paybacks);

  // Steps 3 and 4 count the business while it keeps acquiring at the scenario's pace: the
  // monthly need includes that acquisition spend, and a step is reached in the first month
  // whose profit (revenue − all costs, acquisition included) covers the amount.
  const cac = p.plans.reduce((s, plan) => s + plan.share * (terms(plan, p).a.cac ?? 0), 0);
  const acquisition = Math.max(p.new_customers_per_month ?? 0, 0) * cac;
  const fixed = p.costs.fixed_monthly ?? 0;
  const need = amount => (avg > 0 ? Math.ceil((fixed + acquisition + amount) / avg) : null);
  const NONE = 'contribution per customer ≤ 0';
  const climb = (step, name, amount) => {
    const hit = business.months.find(m => m.net >= amount);
    const reached_month = avg > 0 && hit ? hit.m : null;
    return { step, name, pass: reached_month !== null, value: avg, threshold: amount, customers_needed: need(amount), reached_month, ...(avg > 0 ? {} : { reason: NONE }) };
  };
  const profit_last_month = business.months.length ? business.months[business.months.length - 1].net : 0;
  const goal = typeof p.goal_monthly === 'number'
    ? { ...climb(4, 'goal', p.goal_monthly), profit_last_month }
    : { step: 4, name: 'goal', pass: false, value: avg, threshold: null, customers_needed: null, reached_month: null, reason: 'no goal', profit_last_month,
        references: (p.reference_goals ?? REFERENCE_GOALS).map(g => ({ goal: g, customers_needed: need(g) })) };

  return [
    { step: 1, name: 'gross_margin', pass: margin >= marginMin, value: margin, threshold: marginMin },
    { step: 2, name: 'cac_payback', pass: worstPayback !== null && worstPayback <= paybackMax, value: worstPayback, threshold: paybackMax },
    climb(3, 'pays_monthly', 0),
    goal,
  ];
}

// Which premise decides the verdict. For each path (e.g. 'costs.fixed_monthly',
// 'plans[0].costs.support_hours_per_customer_month'), runs the model at half and at double the
// value and reports the effect on margin and breakeven, and which verdicts flip. When one does,
// `flip_at` is the value where it flips, found by bisection on this same model.
const PATH_PART = /([^.[\]]+)|\[(\d+)\]/g;
const parts = path => [...path.matchAll(PATH_PART)].map(m => (m[2] !== undefined ? Number(m[2]) : m[1]));
const read = (obj, path) => parts(path).reduce((o, k) => (o == null ? undefined : o[k]), obj);
function withValue(p, path, v) {
  const copy = structuredClone(p);
  const ks = parts(path);
  let o = copy;
  for (const k of ks.slice(0, -1)) o = o[k] ??= {};
  o[ks[ks.length - 1]] = v;
  // Fixed costs listed item by item add up to fixed_monthly again.
  if (Array.isArray(copy.costs?.fixed_items)) copy.costs.fixed_monthly = copy.costs.fixed_items.reduce((s, x) => s + x.v, 0);
  return copy;
}

function verdict(p) {
  const unit = unitEconomics(p), business = simulateBusiness(p);
  const steps = ladder(p, unit, business);
  const v = {
    gross_margin: steps[0].pass, cac_payback: steps[1].pass, pays_monthly: steps[2].pass,
    pays_for_itself: business.breakeven_month !== null,
  };
  if (steps[3].reason !== 'no goal') v.goal = steps[3].pass;
  return { v, margin: steps[0].value, breakeven_month: business.breakeven_month };
}

const PRIORITY = ['gross_margin', 'pays_monthly', 'pays_for_itself', 'cac_payback', 'goal'];

export function sensitivity(p, paths) {
  const horizon = p.horizon_months ?? 12;
  const months = b => b ?? horizon + 1;
  const base = verdict(p);
  const out = [];
  for (const path of paths) {
    const value = read(p, path);
    if (typeof value !== 'number' || value === 0) continue;
    const ends = { low: value / 2, high: value * 2 };
    const runs = { low: verdict(withValue(p, path, ends.low)), high: verdict(withValue(p, path, ends.high)) };
    const flipped = side => Object.keys(base.v).filter(k => runs[side].v[k] !== base.v[k]);
    const flips = [...new Set([...flipped('high'), ...flipped('low')])];
    // The value where the most important verdict flips: margin first, then the rest.
    let flip_at = null, flip_key = null;
    if (flips.length) {
      const key = PRIORITY.find(k => flips.includes(k));
      const side = flipped('high').includes(key) ? 'high' : 'low';
      flip_key = key;
      let a = value, b = ends[side];
      for (let i = 0; i < 40; i++) {
        const mid = (a + b) / 2;
        if (verdict(withValue(p, path, mid)).v[key] === base.v[key]) a = mid; else b = mid;
      }
      flip_at = (a + b) / 2;
    }
    const effect = Math.max(...['low', 'high'].map(s => Math.abs(runs[s].margin - base.margin) * 100 + Math.abs(months(runs[s].breakeven_month) - months(base.breakeven_month))));
    out.push({
      path, base: value, low: ends.low, high: ends.high, flips, flip_key, flip_at,
      margin: { base: base.margin, low: runs.low.margin, high: runs.high.margin },
      breakeven_month: { base: base.breakeven_month, low: runs.low.breakeven_month, high: runs.high.breakeven_month },
      effect,
    });
  }
  return out.sort((x, y) => (y.flips.length > 0) - (x.flips.length > 0) || y.effect - x.effect);
}
