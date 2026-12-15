// Central API base URL.
// - Local development: the Express server on :5000 (Vite runs on :5173).
// - Production: VITE_API_URL (set at build time, e.g. the API subdomain), or
//   the same origin when the app is served by the API server itself.
const isLocalhost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

const BASE_URL =
  import.meta.env.VITE_API_URL ||
  (isLocalhost ? "http://localhost:5000/api" : `${window.location.origin}/api`);

export default BASE_URL;
