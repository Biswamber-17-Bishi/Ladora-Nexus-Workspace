import { Check } from "lucide-react";

import { formatMoney } from "../../services/billingService";

/**
 * Currency toggle + the four billing periods (1 / 3 / 6 / 12 months) with
 * their discount. Works controlled: pass `currency`/`months` and handlers.
 */
export default function PlanPicker({
  catalog,
  currency = "USD",
  months = 1,
  onCurrencyChange,
  onMonthsChange,
  className = "",
  dense = false,
}) {
  if (!catalog) return null;

  const intervals = catalog.intervals || [];

  return (
    <div className={className}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-faint">
          Billing period
        </p>

        <div
          className="flex rounded-lg border border-line bg-surface-2 p-0.5"
          role="group"
          aria-label="Currency"
        >
          {(catalog.currencies || []).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => onCurrencyChange?.(item.code)}
              aria-pressed={currency === item.code}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                currency === item.code
                  ? "bg-surface-1 text-ink shadow-sm"
                  : "text-faint hover:text-muted"
              }`}
            >
              {item.symbol} {item.code}
            </button>
          ))}
        </div>
      </div>

      <div className={`grid gap-2 ${dense ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"}`}>
        {intervals.map((interval) => {
          const price = interval.prices?.[currency] || interval.prices?.USD;
          const selected = Number(months) === interval.months;

          return (
            <button
              key={interval.months}
              type="button"
              onClick={() => onMonthsChange?.(interval.months)}
              aria-pressed={selected}
              className={`relative rounded-xl border p-3 text-left transition-colors ${
                selected
                  ? "border-cyan/60 bg-cyan/10"
                  : "border-line bg-surface-1 hover:border-line hover:bg-surface-2"
              }`}
            >
              {interval.discountPct > 0 && (
                <span className="absolute right-2 top-2 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  −{interval.discountPct}%
                </span>
              )}

              <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                {selected && <Check size={13} className="text-cyan" />}
                {interval.label}
              </span>
              <span className="mt-1 block text-lg font-bold tracking-tight text-ink">
                {formatMoney(price?.total ?? 0, currency)}
              </span>
              <span className="block text-[11px] text-faint">
                {formatMoney(price?.monthlyEquivalent ?? 0, currency)}/month
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-2 text-[11px] leading-4 text-faint">
        Prices shown in {currency}. Cancel anytime; access continues until the
        end of the paid period.
      </p>
    </div>
  );
}
