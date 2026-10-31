// ==========================
// Minimal in-memory sliding-window rate limiter (per user or per IP).
// No external dependency; buckets are pruned on access and capped to
// avoid unbounded memory growth. Suitable for a single-process server.
// ==========================

const buckets = new Map(); // key -> [timestamps]
const MAX_KEYS = 5000;

const prune = (arr, windowMs, now) => {
  while (arr.length && arr[0] <= now - windowMs) arr.shift();
  return arr;
};

/**
 * @param {number} max       max requests per window
 * @param {number} windowMs  window length in ms
 * @param {string} label     bucket namespace (route identity)
 */
export const rateLimit = (max, windowMs, label) => (req, res, next) => {
  const identity = req.user?.id || req.ip || "anon";
  const key = `${label}:${identity}`;
  const now = Date.now();

  if (buckets.size > MAX_KEYS) {
    // Hard prune: drop expired entries from every bucket
    for (const [k, v] of buckets) {
      prune(v, windowMs, now);
      if (v.length === 0) buckets.delete(k);
    }
  }

  const arr = prune(buckets.get(key) || (buckets.set(key, []), buckets.get(key)), windowMs, now);

  if (arr.length >= max) {
    const retryAfter = Math.ceil((arr[0] + windowMs - now) / 1000);
    res.set("Retry-After", String(retryAfter));
    return res.status(429).json({
      success: false,
      message: `Too many requests. Please wait ${retryAfter}s and try again.`,
    });
  }

  arr.push(now);
  next();
};
