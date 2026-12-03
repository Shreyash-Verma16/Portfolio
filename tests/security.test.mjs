import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import analyticsHandler from '../api/analytics.js';
import chatHandler from '../api/chat.js';
import { enforceRateLimit, sanitizeSecrets } from '../api/_security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function mockReq({ method = 'GET', headers = {}, body = undefined, ip = '10.0.0.1' } = {}) {
  return {
    method,
    headers: { host: '127.0.0.1:3000', ...headers },
    body,
    socket: { remoteAddress: ip },
  };
}

function mockRes() {
  const headers = new Map();
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers.set(String(k).toLowerCase(), String(v));
    },
    getHeader(k) {
      return headers.get(String(k).toLowerCase());
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end(raw) {
      if (raw !== undefined) this.body = raw;
      return this;
    },
  };
}

test('sanitizeSecrets redacts API keys, access tokens, and bearer strings', () => {
  const sample = 'Error at https://api.example.com?key=AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz12345&access_token=secret123 Bearer EAAzAbCdEfGhIjKlMnOpQrStUvWxYz';
  const cleaned = sanitizeSecrets(sample);
  assert.ok(!cleaned.includes('AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz12345'));
  assert.ok(!cleaned.includes('secret123'));
  assert.ok(!cleaned.includes('EAAzAbCdEfGhIjKlMnOpQrStUvWxYz'));
  assert.ok(cleaned.includes('[REDACTED]'));
});

test('/api/chat rejects disallowed cross-origin requests with 403', async () => {
  const req = mockReq({
    method: 'POST',
    headers: { origin: 'https://evil-attacker.example' },
    body: { message: 'Hello' },
  });
  const res = mockRes();
  await chatHandler(req, res);
  assert.equal(res.statusCode, 403);
});

test('/api/chat rejects non-POST methods with 405', async () => {
  const req = mockReq({ method: 'GET' });
  const res = mockRes();
  await chatHandler(req, res);
  assert.equal(res.statusCode, 405);
});

test('/api/chat rejects empty, oversized, or malformed payloads with 400', async () => {
  const cases = [
    null,
    [],
    { message: '' },
    { message: 12345 },
    { message: 'x'.repeat(1001) },
    { message: 'hi', history: 'not-an-array' },
  ];
  for (const body of cases) {
    const req = mockReq({ method: 'POST', body, ip: '10.0.0.2' });
    const res = mockRes();
    await chatHandler(req, res);
    assert.equal(res.statusCode, 400);
  }
});

test('/api/analytics rejects disallowed cross-origin requests with 403 and POST with 405', async () => {
  const badOriginReq = mockReq({
    method: 'GET',
    headers: { origin: 'https://evil-attacker.example' },
  });
  const badOriginRes = mockRes();
  await analyticsHandler(badOriginReq, badOriginRes);
  assert.equal(badOriginRes.statusCode, 403);

  const badMethodReq = mockReq({ method: 'POST' });
  const badMethodRes = mockRes();
  await analyticsHandler(badMethodReq, badMethodRes);
  assert.equal(badMethodRes.statusCode, 405);
});

test('rate limiter blocks requests after threshold with Retry-After', () => {
  const ip = '192.0.2.99';
  for (let i = 0; i < 5; i++) {
    const res = mockRes();
    assert.equal(enforceRateLimit(mockReq({ ip }), res, { prefix: 'test', max: 5, windowMs: 60_000 }), true);
  }
  const blockedRes = mockRes();
  assert.equal(enforceRateLimit(mockReq({ ip }), blockedRes, { prefix: 'test', max: 5, windowMs: 60_000 }), false);
  assert.ok(Number(blockedRes.getHeader('retry-after')) >= 1);
});

test('local server blocks dotfiles, backend dirs, and path traversal with 403', async () => {
  const paths = ['/.env', '/.env.example', '/api/chat.js', '/scripts/tracker.js', '/package.json', '/../.env'];
  for (const p of paths) {
    const res = await fetch(`http://127.0.0.1:3000${p}`);
    assert.equal(res.status, 403, `Expected 403 for ${p}, got ${res.status}`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
  }
});

test('creator.html replaces old Creator page and has no hardcoded API keys', () => {
  const creatorHtml = fs.readFileSync(path.join(ROOT, 'creator.html'), 'utf8');
  assert.ok(creatorHtml.includes('Creator Analytics'));
  assert.ok(creatorHtml.includes('Our Latest Work'));
  assert.ok(creatorHtml.includes('STAY CURIOUS. KEEP CREATING.'));
  assert.ok(creatorHtml.includes('assets/ai-assistant.js'));
  assert.ok(!/AIza[0-9A-Za-z_-]{20,}|EAA[0-9A-Za-z]{20,}|IGAA[0-9A-Za-z]{20,}/.test(creatorHtml));
});
