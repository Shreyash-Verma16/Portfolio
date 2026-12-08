// Shared security helpers for Vercel Serverless Functions (prefixed with _ so Vercel does not expose as an endpoint).

const rateBuckets = new Map();

/**
 * Redacts API keys, OAuth tokens, and bearer secrets from messages before logging or returning to clients.
 */
export function sanitizeSecrets(message) {
  return String(message || 'Unexpected error')
    .replace(/([?&](?:key|access_token|client_secret|refresh_token)=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]')
    .replace(/\b(AIza[0-9A-Za-z_-]{20,}|EAA[0-9A-Za-z_-]{20,}|IGAA[0-9A-Za-z_-]{20,})\b/g, '[REDACTED]');
}

function stripTrailingSlashes(value) {
  let s = String(value || '').trim();
  while (s.endsWith('/')) {
    s = s.slice(0, -1);
  }
  return s;
}

function getAllowedOrigins(req) {
  const allowed = new Set();
  const host = String(req?.headers?.host || '').trim();
  if (host) {
    const proto = host.startsWith('127.0.0.1') || host.startsWith('localhost') ? 'http' : 'https';
    allowed.add(`${proto}://${host}`);
  }
  if (process.env.VERCEL_URL) {
    allowed.add(`https://${String(process.env.VERCEL_URL).trim()}`);
  }
  if (process.env.ALLOWED_ORIGINS) {
    for (const entry of String(process.env.ALLOWED_ORIGINS).split(',')) {
      const trimmed = stripTrailingSlashes(entry);
      if (trimmed) allowed.add(trimmed);
    }
  }
  return allowed;
}

function isLocalOrigin(origin) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
}

/**
 * Applies strict origin-allowlist CORS headers and standard security headers.
 * Returns false if an explicit untrusted Origin header was sent (caller should reply 403).
 */
export function applyApiSecurityHeaders(req, res, methods = 'GET,OPTIONS') {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  const origin = stripTrailingSlashes(req?.headers?.origin);
  if (!origin) {
    // Same-origin navigation or server-to-server request without Origin header
    return true;
  }

  const allowed = getAllowedOrigins(req);
  if (allowed.has(origin) || (!process.env.VERCEL && isLocalOrigin(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    return true;
  }

  return false;
}

/**
 * Simple in-memory sliding-window rate limiter per client IP.
 * Protects individual server/serverless instances from burst abuse.
 */
export function enforceRateLimit(req, res, { prefix = 'api', max = 30, windowMs = 60_000 } = {}) {
  const xff = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = xff || req?.socket?.remoteAddress || 'unknown';
  const bucketKey = `${prefix}:${ip}`;
  const now = Date.now();
  const cutoff = now - windowMs;

  const timestamps = (rateBuckets.get(bucketKey) || []).filter((ts) => ts > cutoff);
  if (timestamps.length >= max) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    rateBuckets.set(bucketKey, timestamps);
    return false;
  }

  timestamps.push(now);
  rateBuckets.set(bucketKey, timestamps);

  // Prevent unbounded Map growth under high cardinality
  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      if (!list.some((ts) => ts > cutoff)) rateBuckets.delete(k);
    }
  }
  return true;
}
