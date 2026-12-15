import { apiRequest } from "./http";

const query = (params) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value) !== "") {
      search.set(key, String(value));
    }
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const getAdminOverview = () => apiRequest("/admin/overview");

export const getAdminUsers = ({ page = 1, limit = 20, search = "" } = {}) =>
  apiRequest(`/admin/users${query({ page, limit, search })}`);

export const getAdminSubscriptions = ({ page = 1, limit = 20, status = "" } = {}) =>
  apiRequest(`/admin/subscriptions${query({ page, limit, status })}`);

export const getAdminPayments = ({ page = 1, limit = 20, status = "" } = {}) =>
  apiRequest(`/admin/payments${query({ page, limit, status })}`);

export const getAdminSecurityEvents = ({ page = 1, limit = 20 } = {}) =>
  apiRequest(`/admin/security-events${query({ page, limit })}`);
