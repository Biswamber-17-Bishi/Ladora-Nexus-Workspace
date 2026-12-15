import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BadgeCheck,
  CalendarClock,
  Check,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";

import Button from "../ui/Button";
import PlanPicker from "../billing/PlanPicker";
import BASE_URL from "../../services/api";
import usePlans from "../../lib/usePlans";
import { useAuth } from "../../context/auth";
import {
  cancelSubscription,
  confirmPayment,
  formatMoney,
  getPaymentHistory,
  getSubscription,
  startCheckout,
} from "../../services/billingService";

const methodIcon = {
  card: CreditCard,
  upi: Wallet,
  netbanking: Landmark,
  wallet: Wallet,
};

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

const ensureRazorpay = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Could not load the Razorpay checkout."));
    document.body.appendChild(script);
  });

const StatusBadge = ({ status }) => {
  const tone =
    status === "active" || status === "paid"
      ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300"
      : status === "pending"
        ? "border-amber-400/25 bg-amber-400/10 text-amber-200"
        : "border-line bg-surface-2 text-faint";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tone}`}
    >
      {status}
    </span>
  );
};

export default function BillingSettings() {
  const { user } = useAuth();
  const { catalog, loading: plansLoading } = usePlans();
  const [searchParams, setSearchParams] = useSearchParams();

  const [subscription, setSubscription] = useState(null);
  const [payments, setPayments] = useState([]);
  const [paymentMode, setPaymentMode] = useState("demo");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [currency, setCurrency] = useState(
    searchParams.get("currency") || user?.currency || "USD"
  );
  const [months, setMonths] = useState(
    Number(searchParams.get("plan")) || 3
  );
  const [method, setMethod] = useState("card");

  const confirming = useRef(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [sub, history] = await Promise.all([
        getSubscription(),
        getPaymentHistory(),
      ]);
      setSubscription(sub.subscription);
      setPaymentMode(sub.paymentMode || "demo");
      setPayments(history.payments || []);
    } catch (err) {
      setError(err.message || "Could not load your subscription.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads subscription data from the server on mount
    load();
  }, [load]);

  // Handle the redirect back from Stripe (or a manual refresh of it).
  useEffect(() => {
    const state = searchParams.get("payment");
    const sessionId = searchParams.get("session_id");
    const paymentId = searchParams.get("paymentId");

    if (state === "cancelled") {
      toast("Checkout cancelled.", { icon: "ℹ️" });
      const next = new URLSearchParams(searchParams);
      ["payment", "paymentId"].forEach((key) => next.delete(key));
      setSearchParams(next, { replace: true });
      return;
    }

    if (state !== "success" || !sessionId || !paymentId || confirming.current) {
      return;
    }

    confirming.current = true;

    confirmPayment({ paymentId, sessionId })
      .then(() => {
        toast.success("Payment confirmed. Nexus Pro is active.");
        return load();
      })
      .catch((err) =>
        toast.error(err.message || "Could not confirm the payment.")
      )
      .finally(() => {
        const next = new URLSearchParams(searchParams);
        ["payment", "session_id", "paymentId"].forEach((key) =>
          next.delete(key)
        );
        setSearchParams(next, { replace: true });
      });
  }, [searchParams, setSearchParams, load]);

  const selectedInterval = catalog?.intervals?.find(
    (interval) => interval.months === months
  );
  const price =
    selectedInterval?.prices?.[currency] || selectedInterval?.prices?.USD;
  const methods = catalog?.paymentMethods || [];
  // Fall back to the first available method without an extra render cycle.
  const effectiveMethod = methods.some((item) => item.id === method)
    ? method
    : methods[0]?.id || "";

  const openRazorpay = async (result) => {
    await ensureRazorpay();

    const rzp = new window.Razorpay({
      key: result.keyId,
      order_id: result.order.id,
      amount: result.order.amount,
      currency: result.order.currency,
      name: "Ladora Nexus",
      description: `Nexus Pro · ${months} month${months === 1 ? "" : "s"}`,
      prefill: {
        name: user?.fullName || "",
        email: user?.email || "",
        contact: user?.phone || "",
      },
      theme: { color: "#22d3ee" },
      handler: async (response) => {
        try {
          await confirmPayment({
            paymentId: result.paymentId,
            razorpayOrderId: result.order.id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          toast.success("Payment confirmed. Nexus Pro is active.");
          await load();
        } catch (err) {
          toast.error(err.message || "Payment verification failed.");
        }
      },
      modal: {
        ondismiss: () => toast("Checkout closed.", { icon: "ℹ️" }),
      },
    });

    rzp.on?.("payment.failed", (response) =>
      toast.error(response?.error?.description || "The payment failed.")
    );
    rzp.open();
  };

  const handleSubscribe = async () => {
    if (!effectiveMethod) {
      toast.error("Choose a payment method.");
      return;
    }

    setBusy(true);

    try {
      const result = await startCheckout({
        intervalMonths: months,
        currency,
        method: effectiveMethod,
      });

      if (result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }

      if (result.order) {
        await openRazorpay(result);
        return;
      }

      if (result.activated) {
        toast.success("Nexus Pro activated (test mode).");
        await load();
      }
    } catch (err) {
      toast.error(err.message || "Could not start the checkout.");
    } finally {
      setBusy(false);
    }
  };

  const downloadReceipt = async (payment) => {
    try {
      const response = await fetch(
        `${BASE_URL}/billing/payments/${payment.id}/receipt`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      if (!response.ok) throw new Error("Could not download the receipt.");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `receipt-${payment.receipt || payment.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Cancel renewal? You keep access until the end of the paid period."
      )
    ) {
      return;
    }

    setBusy(true);
    try {
      const data = await cancelSubscription();
      toast.success(data.message);
      await load();
    } catch (err) {
      toast.error(err.message || "Could not cancel the subscription.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-surface-1 p-6 text-sm text-muted">
        <Loader2 size={16} className="animate-spin" /> Loading your subscription…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-xl border border-rose-400/25 bg-rose-400/10 p-3 text-sm text-rose-100">
          {error}
        </p>
      )}

      {/* Current plan */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-1 p-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background:
              "radial-gradient(120% 120% at 0% 0%, rgba(34,211,238,0.12) 0%, transparent 55%)",
          }}
          aria-hidden="true"
        />
        <div className="relative flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-faint">
              Your subscription
            </p>
            <h3 className="mt-1 flex items-center gap-2 text-xl font-semibold text-ink">
              {subscription?.active ? "Nexus Pro" : "Free plan"}
              {subscription?.active && <StatusBadge status="active" />}
              {subscription?.cancelAtPeriodEnd && (
                <span className="rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-amber-200">
                  Cancels {formatDate(subscription.currentPeriodEnd)}
                </span>
              )}
            </h3>
            <p className="mt-1 text-sm text-muted">
              {subscription?.active
                ? `${subscription.amountLabel} · ${subscription.intervalMonths} month period · ${subscription.daysRemaining} day(s) left`
                : "Subscribe to unlock every module with one plan."}
            </p>
            {subscription?.active && (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-faint">
                <CalendarClock size={13} />
                {subscription.cancelAtPeriodEnd ? "Ends" : "Renews"}{" "}
                {formatDate(subscription.currentPeriodEnd)}
              </p>
            )}
          </div>

          {subscription?.active && !subscription.cancelAtPeriodEnd && (
            <Button
              plain
              size="sm"
              variant="dangerGhost"
              onClick={handleCancel}
              loading={busy}
            >
              Cancel renewal
            </Button>
          )}
        </div>
      </div>

      {/* Choose a plan */}
      <div className="rounded-2xl border border-line bg-surface-1 p-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan/10 text-cyan">
            <Sparkles size={17} />
          </span>
          <div>
            <h3 className="text-base font-semibold text-ink">
              {subscription?.active ? "Extend your plan" : "Choose your plan"}
            </h3>
            <p className="text-xs text-muted">
              Longer periods save more. Access is added after your current period.
            </p>
          </div>
        </div>

        {plansLoading && (
          <div className="mt-5 h-32 animate-pulse rounded-xl bg-surface-2" />
        )}

        {catalog && (
          <>
            <div className="mt-5">
              <PlanPicker
                catalog={catalog}
                currency={currency}
                months={months}
                onCurrencyChange={setCurrency}
                onMonthsChange={setMonths}
              />
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-faint">
                Payment method
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {methods.map((item) => {
                  const Icon = methodIcon[item.id] || CreditCard;
                  const selected = effectiveMethod === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setMethod(item.id)}
                      aria-pressed={selected}
                      className={`flex items-center gap-2.5 rounded-xl border p-3 text-left text-sm font-medium transition-colors ${
                        selected
                          ? "border-cyan/60 bg-cyan/10 text-ink"
                          : "border-line bg-surface-2/40 text-muted hover:text-ink"
                      }`}
                    >
                      <Icon size={16} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {selected && <Check size={15} className="text-cyan" />}
                    </button>
                  );
                })}
                {!methods.length && (
                  <p className="rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs text-amber-100 sm:col-span-2">
                    No payment provider is configured on the server. Add Stripe
                    or Razorpay keys in the server environment, then reload.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-bg-deep/50 p-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-faint">
                  Total
                </p>
                <p className="text-2xl font-bold text-ink">
                  {formatMoney(price?.total ?? 0, currency)}
                  {price?.savings > 0 && (
                    <span className="ml-2 align-middle text-xs font-medium text-emerald-300">
                      save {formatMoney(price.savings, currency)}
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted">
                  {months} month{months === 1 ? "" : "s"} ·{" "}
                  {formatMoney(price?.monthlyEquivalent ?? 0, currency)}/month
                </p>
              </div>

              <Button
                onClick={handleSubscribe}
                loading={busy}
                disabled={!methods.length}
                leftIcon={<ShieldCheck size={15} />}
              >
                {subscription?.active ? "Add period" : "Subscribe"}
              </Button>
            </div>

            {paymentMode === "demo" && (
              <p className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/10 p-3 text-xs leading-5 text-amber-100">
                <strong>Test mode:</strong> no real money is charged until the
                server has Stripe or Razorpay keys. Subscriptions activated in
                test mode are marked as demo payments.
              </p>
            )}
          </>
        )}
      </div>

      {/* History */}
      <div className="rounded-2xl border border-line bg-surface-1 p-5">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent/10 text-cyan">
            <ReceiptText size={17} />
          </span>
          <div>
            <h3 className="text-base font-semibold text-ink">Payment history</h3>
            <p className="text-xs text-muted">
              Receipts for every subscription payment on this account.
            </p>
          </div>
        </div>

        {payments.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-center text-sm text-faint">
            No payments yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="text-[10px] uppercase tracking-wide text-faint">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 font-medium">Date</th>
                  <th className="py-2 pr-3 font-medium">Description</th>
                  <th className="py-2 pr-3 font-medium">Receipt</th>
                  <th className="py-2 pr-3 text-right font-medium">Amount</th>
                  <th className="py-2 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 pr-3 text-muted">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </td>
                    <td className="py-2.5 pr-3 text-muted">
                      Nexus Pro · {payment.intervalMonths || "—"} month(s)
                      <span className="ml-1 text-faint">({payment.method})</span>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[10px] text-faint">
                      {payment.receipt || "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-semibold text-ink">
                      {payment.amountLabel}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <StatusBadge status={payment.status} />
                        {["paid", "refunded"].includes(payment.status) && (
                          <button
                            type="button"
                            onClick={() => downloadReceipt(payment)}
                            title="Download receipt"
                            aria-label="Download receipt"
                            className="flex h-7 w-7 items-center justify-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-ink"
                          >
                            <Download size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Security footnote */}
      <p className="flex items-start gap-2 px-1 text-[11px] leading-4 text-faint">
        <BadgeCheck size={13} className="mt-0.5 shrink-0 text-emerald-400" />
        Payments are handled by PCI-compliant providers. Ladora Nexus stores
        only the receipt, amount and status — never your card or UPI details.
      </p>
    </div>
  );
}
