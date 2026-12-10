/**
 * extractSubdomain.js
 *
 * A pure utility function – no Express, no Mongoose, easy to unit-test.
 *
 * Given a hostname string, it returns the subdomain part or null.
 *
 * Examples:
 *   "abc.localhost"        → "abc"
 *   "xyz.localhost"        → "xyz"
 *   "abc.tenantos.com"     → "abc"
 *   "localhost"            → null   (no subdomain)
 *   "localhost:5000"       → null   (port is stripped first)
 *   "abc.localhost:5173"   → "abc"  (port is stripped first)
 *   ""                     → null
 *
 * How it works:
 *   1. Strip any port number  (hostname:PORT → hostname)
 *   2. Split by "."
 *   3. If there is more than one part, the first part is the subdomain
 *   4. Special case: if the host is just "localhost" there is no subdomain
 */

const extractSubdomain = (hostname = '') => {
  // 1. Remove port if present  e.g. "abc.localhost:5173" → "abc.localhost"
  const host = hostname.split(':')[0];

  if (!host) return null;

  // 2. Split by dots
  const parts = host.split('.');

  // 3. Single part means plain "localhost" or a bare domain with no subdomain
  if (parts.length <= 1) return null;

  // 4. First part is the subdomain
  const subdomain = parts[0].toLowerCase().trim();

  // Reject obviously invalid values
  if (!subdomain || subdomain === 'www') return null;

  return subdomain;
};

module.exports = extractSubdomain;
