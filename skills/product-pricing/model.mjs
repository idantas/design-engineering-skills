// All the money math. Everything here is per customer-month unless the name says otherwise.

const MAX_PAYBACK_MONTHS = 60;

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

  let cac_payback_months = null, sum = 0;
  const cash = customerCash(plan, price, p);
  for (let i = 0; i < cash.length; i++) {
    sum += cash[i];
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
