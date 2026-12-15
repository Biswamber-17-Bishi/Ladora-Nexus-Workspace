import { apiRequest } from "./http";

export const getPlans = () => apiRequest("/billing/plans", { token: null });

export const getSubscription = () => apiRequest("/billing/subscription");

export const getEntitlement = () => apiRequest("/billing/entitlement");

export const getPaymentHistory = () => apiRequest("/billing/payments");

export const startCheckout = (payload) =>
  apiRequest("/billing/checkout", { method: "POST", body: payload });

export const confirmPayment = (payload) =>
  apiRequest("/billing/confirm", { method: "POST", body: payload });

export const cancelSubscription = () =>
  apiRequest("/billing/cancel", { method: "POST" });

export const formatMoney = (minor, currency = "USD") =>
  new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format((Number(minor) || 0) / 100);
