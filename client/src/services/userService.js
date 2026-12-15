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
