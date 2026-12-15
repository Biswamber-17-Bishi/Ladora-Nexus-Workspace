// ==========================
// Subscription catalog
// One product ("Nexus Pro") billed at 1 / 3 / 6 / 12 month intervals with
// increasing discounts. Prices are stored in minor units (cents / paise).
// ==========================

export const PLAN = {
  id: "nexus-pro",
  name: "Nexus Pro",
  tagline: "Every module, unlimited access.",
  features: [
    "All AI modules in one workspace",
    "Unlimited chat, documents, data cleaning and analysis",
    "Priority AI responses",
    "Subscription reports, exports and ML prep",
    "Profile, billing and security controls",
  ],
};

export const CURRENCIES = {
  USD: { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US" },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN" },
};

// Monthly list price per currency, in minor units.
export const BASE_MONTHLY = {
  USD: 399, // $3.99
  INR: 30000, // ₹300.00
};

export const INTERVALS = [
  { months: 1, discountPct: 0, key: "monthly", label: "1 month" },
  { months: 3, discountPct: 5, key: "quarterly", label: "3 months" },
  { months: 6, discountPct: 10, key: "half_yearly", label: "6 months" },
  { months: 12, discountPct: 15, key: "yearly", label: "1 year" },
];

export const PAYMENT_METHODS = [
  { id: "card", label: "Credit / Debit card", provider: "stripe" },
  { id: "upi", label: "UPI", provider: "razorpay" },
  { id: "netbanking", label: "Net banking", provider: "razorpay" },
  { id: "wallet", label: "Wallet", provider: "razorpay" },
];

export const getInterval = (months) =>
  INTERVALS.find((interval) => interval.months === Number(months)) || null;

export const isCurrency = (currency) =>
  Object.prototype.hasOwnProperty.call(CURRENCIES, String(currency));

/**
 * Price a plan for a currency + interval.
 * Returns amounts in minor units: `gross` (no discount), `total` (charged),
 * `savings` and the effective monthly price.
 */
export const priceFor = (currency, months) => {
  const code = isCurrency(currency) ? currency : "USD";
  const interval = getInterval(months);
  if (!interval) return null;

  const base = BASE_MONTHLY[code];
  const gross = base * interval.months;
  const total = Math.round(gross * (1 - interval.discountPct / 100));

  return {
    currency: code,
    months: interval.months,
    discountPct: interval.discountPct,
    baseMonthly: base,
    gross,
    total,
    savings: gross - total,
    monthlyEquivalent: Math.round(total / interval.months),
  };
};

export const formatAmount = (minor, currency) => {
  const meta = CURRENCIES[currency] || CURRENCIES.USD;

  return new Intl.NumberFormat(meta.locale, {
    style: "currency",
    currency: meta.code,
  }).format(Number(minor || 0) / 100);
};

export const buildPlanCatalog = () => ({
  plan: PLAN,
  currencies: Object.values(CURRENCIES),
  intervals: INTERVALS.map((interval) => ({
    ...interval,
    prices: Object.fromEntries(
      Object.keys(CURRENCIES).map((currency) => [
        currency,
        priceFor(currency, interval.months),
      ])
    ),
  })),
  paymentMethods: PAYMENT_METHODS,
});
