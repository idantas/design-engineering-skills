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

// One customer's cash, month by month, starting at month 1. Used for the CAC payback.
function customerCash(plan, price, p) {
  const c = p.costs, a = p.acquisition;
  const paid = price * (1 - discountFor(a));
  const serve = serviceCost(c);
  const free = a.free_months ?? 0;
  const cash = [];
  for (let m = 1; m <= MAX_PAYBACK_MONTHS; m++) {
    if (m <= free) { cash.push(-serve); continue; }
    if (plan.model === 'one_time') {
      cash.push((m === free + 1 ? paid * (1 - c.tax_pct) - fee(c, paid) : 0) - serve);
    } else {
      cash.push(paid * (1 - c.tax_pct) - fee(c, paid) - serve);
    }
  }
  return cash;
}

function unitFor(plan, price, p) {
  const c = p.costs;
  const paid = price * (1 - discountFor(p.acquisition));
  const window = plan.model === 'one_time' ? (plan.update_window_months || 12) : 1;
  const net_revenue = paid * (1 - c.tax_pct) / window;
  const cogs = fee(c, paid) / window + serviceCost(c);
  const contribution = net_revenue - cogs;
  const gross_margin_pct = net_revenue > 0 ? contribution / net_revenue : 0;

  // Churn at the end of each month: month i+1 counts only the share of customers still there.
  const stay = 1 - Math.min(Math.max(p.churn_monthly ?? 0, 0), 1);
  let cac_payback_months = null, sum = 0;
  const cash = customerCash(plan, price, p);
  for (let i = 0; i < cash.length; i++) {
    sum += cash[i] * stay ** i;
    if (sum >= (p.acquisition.cac ?? 0) && sum > 0) { cac_payback_months = i + 1; break; }
  }
  return { net_revenue, cogs, contribution, gross_margin_pct, cac_payback_months };
}

export function unitEconomics(p) {
  const out = {};
  const founder = (p.acquisition.founder_spots ?? 0) > 0;
  for (const plan of p.plans) {
    out[plan.id] = {
      full: unitFor(plan, plan.price, p),
      founder: founder ? unitFor(plan, p.acquisition.founder_price, p) : null,
    };
  }
  return out;
}

// The business month by month: cohorts arrive at the start of a month, churn at its end.
export function simulateBusiness(p) {
  const c = p.costs, a = p.acquisition;
  const horizon = p.horizon_months ?? 12;
  const free = a.free_months ?? 0;
  const churn = Math.min(Math.max(p.churn_monthly ?? 0, 0), 1);
  const discount = discountFor(a);
  const serve = serviceCost(c);
  let founderLeft = Math.max(a.founder_spots ?? 0, 0);
  const cohorts = [];
  const months = [];
  let cumulative = 0, breakeven_month = null, monthly_profit_month = null;

  for (let m = 1; m <= horizon; m++) {
    const total = Math.max(p.new_customers_per_month, 0);
    const founders = Math.min(total, founderLeft);
    founderLeft -= founders;
    for (const plan of p.plans) {
      if (founders > 0) cohorts.push({ plan, price: a.founder_price, start: m, count: founders * plan.share });
      if (total - founders > 0) cohorts.push({ plan, price: plan.price, start: m, count: (total - founders) * plan.share });
    }

    let revenue = 0, costs = 0, active = 0;
    for (const k of cohorts) {
      const age = m - k.start + 1;
      active += k.count;
      costs += k.count * serve;
      let pays = 0;
      if (age > free) {
        const paid = k.price * (1 - discount);
        if (k.plan.model === 'one_time') {
          const window = k.plan.update_window_months || 12;
          if (age === free + 1) pays = paid;
          else if (age > free + 1 && (age - free - 1) % window === 0) pays = (k.plan.renewal_price ?? 0) * (1 - discount) * (k.plan.renewal_rate ?? 0);
        } else pays = paid;
      }
      if (pays > 0) {
        revenue += k.count * pays * (1 - c.tax_pct);
        costs += k.count * fee(c, pays);
      }
    }
    costs += total * (a.cac ?? 0) + (c.fixed_monthly ?? 0) + (m === 1 ? (c.initial_investment ?? 0) : 0);
    const net = revenue - costs;
    cumulative += net;
    months.push({ m, new: total, active, revenue, costs, net, cumulative });
    if (monthly_profit_month === null && net >= 0) monthly_profit_month = m;
    if (breakeven_month === null && cumulative >= 0) breakeven_month = m;
    for (const k of cohorts) k.count *= 1 - churn;
  }
  return { months, breakeven_month, monthly_profit_month };
}

// The profitability ladder (spec: "Escada de rentabilidade").
// Default thresholds: AI products 45% gross margin (ICONIQ, State of AI, Jul 2026),
// software without AI cost 76% (Benchmarkit, Jun 2026); CAC payback ≤ 12 months.
export function ladder(p, unit, business) {
  const t = p.thresholds ?? {};
  const hasAiCost = (p.costs.variable_per_unit ?? 0) > 0;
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
  const acquisition = Math.max(p.new_customers_per_month ?? 0, 0) * (p.acquisition.cac ?? 0);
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
