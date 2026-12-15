import { useState } from "react";
import {
  BadgeCheck,
  Check,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";

import Navbar from "../../components/navigation/Navbar";
import Container from "../../components/ui/Container";
import ButtonLink from "../../components/ui/ButtonLink";
import PlanPicker from "../../components/billing/PlanPicker";
import usePlans from "../../lib/usePlans";
import { useAuth } from "../../context/auth";
import { formatMoney } from "../../services/billingService";

const methodIcon = {
  card: CreditCard,
  upi: Wallet,
  netbanking: BadgeCheck,
  wallet: Wallet,
};

const guarantees = [
  {
    icon: ShieldCheck,
    title: "Secure by default",
    text: "Encrypted transport, hashed passwords, rate limits and a personal audit log of every account action.",
  },
  {
    icon: Lock,
    title: "Your data stays yours",
    text: "Datasets and documents are scoped to your account. We never train on your content.",
  },
  {
    icon: RefreshCw,
    title: "Cancel anytime",
    text: "Turn off renewal in one click. You keep access until the end of the period you paid for.",
  },
];

export default function PricingPage() {
  const { catalog, loading, error } = usePlans();
  const { user } = useAuth();

  const [currency, setCurrency] = useState("USD");
  const [months, setMonths] = useState(3);

  const selected = catalog?.intervals?.find((i) => i.months === months);
  const price = selected?.prices?.[currency] || selected?.prices?.USD;

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <Navbar />

      <main>
        <section className="relative overflow-hidden py-14 sm:py-20">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -top-32 left-1/2 h-[420px] w-[520px] -translate-x-1/2 rounded-full bg-accent/15 blur-[160px]" />
          </div>

          <Container className="relative">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-cyan">
                <Sparkles size={13} /> Pricing
              </span>
              <h1 className="mt-5 text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
                One plan. Every module.
              </h1>
              <p className="mt-4 text-base leading-7 text-muted sm:text-lg">
                {catalog?.plan?.tagline ||
                  "Pick how long you want to pay for and save more the longer you stay."}{" "}
                Pay in dollars or rupees with the method you already use.
              </p>
            </div>

            <div className="mx-auto mt-10 grid max-w-5xl gap-6 lg:grid-cols-[1.15fr_0.85fr]">
              {/* Plan card */}
              <div className="rounded-2xl border border-line bg-surface-1 p-5 sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-ink">
                      {catalog?.plan?.name || "Nexus Pro"}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Everything Ladora Nexus can do, for one price.
                    </p>
                  </div>
                  <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                    Save up to 15%
                  </span>
                </div>

                {loading && (
                  <div className="mt-8 h-40 animate-pulse rounded-xl bg-surface-2" />
                )}
                {error && (
                  <p className="mt-6 rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-100">
                    {error}
                  </p>
                )}

                {catalog && (
                  <div className="mt-6">
                    <PlanPicker
                      catalog={catalog}
                      currency={currency}
                      months={months}
                      onCurrencyChange={setCurrency}
                      onMonthsChange={setMonths}
                    />

                    <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-xl border border-line bg-bg-deep/50 p-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.16em] text-faint">
                          Due today
                        </p>
                        <p className="text-3xl font-bold tracking-tight text-ink">
                          {formatMoney(price?.total ?? 0, currency)}
                        </p>
                        <p className="text-xs text-muted">
                          for {months} month{months === 1 ? "" : "s"} ·{" "}
                          {formatMoney(price?.monthlyEquivalent ?? 0, currency)}
                          /month
                          {price?.savings > 0 && (
                            <span className="ml-1 text-emerald-300">
                              (save {formatMoney(price.savings, currency)})
                            </span>
                          )}
                        </p>
                      </div>

                      <ButtonLink
                        to={
                          user
                            ? `/dashboard/profile?tab=billing&plan=${months}&currency=${currency}`
                            : `/register`
                        }
                        size="lg"
                      >
                        {user ? "Subscribe now" : "Get started"}
                      </ButtonLink>
                    </div>
                  </div>
                )}

                <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                  {(catalog?.plan?.features || []).map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm leading-6 text-muted"
                    >
                      <Check
                        size={15}
                        className="mt-1 shrink-0 text-emerald-400"
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Trust column */}
              <div className="space-y-3">
                {guarantees.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="rounded-2xl border border-line bg-surface-1 p-4"
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan/10 text-cyan">
                          <Icon size={16} />
                        </span>
                        {item.title}
                      </div>
                      <p className="mt-2 text-xs leading-5 text-muted">
                        {item.text}
                      </p>
                    </div>
                  );
                })}

                <div className="rounded-2xl border border-line bg-surface-1 p-4">
                  <p className="text-sm font-semibold text-ink">
                    Accepted payment methods
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(catalog?.paymentMethods || []).map((method) => {
                      const Icon = methodIcon[method.id] || CreditCard;
                      return (
                        <span
                          key={method.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-[11px] font-medium text-muted"
                        >
                          <Icon size={13} /> {method.label}
                        </span>
                      );
                    })}
                    {!catalog?.paymentMethods?.length && (
                      <span className="text-xs text-faint">
                        Card, UPI, net banking and wallets
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-[11px] leading-4 text-faint">
                    Card payments are processed by Stripe; UPI, net banking and
                    wallets by Razorpay. Ladora Nexus never sees your card
                    details.
                  </p>
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>
    </div>
  );
}
