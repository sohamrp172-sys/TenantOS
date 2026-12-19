/**
 * rateLimiter.js  –  simple in-memory rate limiter (no extra package)
 *
 *   const limiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 });
 *   router.post('/register', limiter, handler);
 *
 * Each client IP may make `max` requests per `windowMs`. After that the API
 * answers 429 "Too Many Requests" with a Retry-After header (in seconds).
 *
 * Limits of this version (fine for a demo, not for production):
 *   - Counters live in this server's memory. They reset on restart, and each
 *     server instance keeps its own count. For several instances use Redis.
 *   - Behind a proxy (Render, Vercel) req.ip is the proxy's address unless
 *     Express "trust proxy" is configured, so all users would share one limit.
 */

const createRateLimiter = ({ windowMs, max, message } = {}) => {
  if (!Number.isFinite(windowMs) || windowMs <= 0 || !Number.isFinite(max) || max <= 0) {
    throw new Error('createRateLimiter needs a positive windowMs and max');
  }

  const hits = new Map(); // ip → { count, resetAt }

  // Remove expired entries now and then so the Map cannot grow forever.
  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, Math.min(windowMs, 60 * 1000));
  sweep.unref(); // do not keep the process alive just for cleanup

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || 'unknown';

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: 'Too Many Requests',
        message: message || `Too many requests. Try again in ${retryAfter} seconds.`,
      });
    }
    return next();
  };
};

module.exports = createRateLimiter;
