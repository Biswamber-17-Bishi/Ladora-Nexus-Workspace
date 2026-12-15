import { apiRequest } from "./http";

export const updateProfile = (payload) =>
  apiRequest("/users/profile", { method: "PUT", body: payload });

export const changePassword = (payload) =>
  apiRequest("/users/password", { method: "POST", body: payload });

export const signOutEverywhere = () =>
  apiRequest("/users/logout-all", { method: "POST" });

export const getAuditLog = ({ page = 1, limit = 20, category = "" } = {}) => {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (category) params.set("category", category);

  return apiRequest(`/users/audit-log?${params.toString()}`);
};

// ==========================
// Devices / sessions
// ==========================
export const getSessions = () => apiRequest("/users/sessions");

export const revokeSession = (sessionId) =>
  apiRequest(`/users/sessions/${encodeURIComponent(sessionId)}`, {
    method: "DELETE",
  });

export const revokeOtherSessions = () =>
  apiRequest("/users/sessions/revoke-others", { method: "POST" });

// ==========================
// Two-factor authentication
// ==========================
export const getMfaStatus = () => apiRequest("/users/mfa");

export const setupMfa = () => apiRequest("/users/mfa/setup", { method: "POST" });

export const enableMfa = (code) =>
  apiRequest("/users/mfa/enable", { method: "POST", body: { code } });

export const disableMfa = (payload) =>
  apiRequest("/users/mfa/disable", { method: "POST", body: payload });

export const regenerateMfaRecoveryCodes = (payload) =>
  apiRequest("/users/mfa/recovery-codes", { method: "POST", body: payload });

// ==========================
// Ladora Privacy Code
// ==========================
export const getPrivacyCode = () => apiRequest("/users/privacy-code");

export const regeneratePrivacyCode = (payload) =>
  apiRequest("/users/privacy-code/regenerate", { method: "POST", body: payload });
