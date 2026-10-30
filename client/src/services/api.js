// Central API base URL.
// In dev this defaults to the local Express server; in any other environment
// set VITE_API_URL (e.g. https://api.yourdomain.com/api) at build time.
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default BASE_URL;
