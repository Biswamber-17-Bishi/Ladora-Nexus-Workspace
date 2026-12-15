import BASE_URL from "./api";

/**
 * Small fetch wrapper used by the newer services.
 *
 * - Adds the bearer token unless `token` is explicitly passed.
 * - Parses JSON and throws an Error carrying `status` + `payload` on failure,
 *   so pages can show the server's message instead of a generic one.
 */
export const apiRequest = async (
  path,
  { method = "GET", body, token } = {}
) => {
  const authToken = token === undefined ? localStorage.getItem("token") : token;
  const headers = {};

  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (authToken) headers.Authorization = `Bearer ${authToken}`;

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    /* empty or non-JSON response */
  }

  if (!response.ok) {
    const error = new Error(
      payload?.message || `Request failed (${response.status})`
    );
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
};
