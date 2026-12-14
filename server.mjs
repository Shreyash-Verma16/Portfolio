import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import analyticsHandler from './api/analytics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const BLOCKED_STATIC_FILES = new Set([
  'package.json',
  'package-lock.json',
  'server.mjs',
  'vercel.json',
  'readme.md',
  'security.md',
]);

const BLOCKED_TOP_DIRS = new Set(['api', 'scripts', 'tests', 'unused']);

const ROOT_CODE_ALIASES = new Set([
  'index.html',
  'person.html',
  'person.css',
  'person.js',
  'developer.html',
  'creator.html',
]);

/**
 * Indexes servable static files at startup so request URLs never flow into fs paths.
 */
function buildStaticFileMap(dir = __dirname, prefix = '') {
  const map = new Map();
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    const relLower = rel.toLowerCase();
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!prefix && BLOCKED_TOP_DIRS.has(entry.name.toLowerCase())) continue;
      for (const [k, v] of buildStaticFileMap(full, rel)) {
        map.set(k, v);
      }
    } else if (entry.isFile() && !BLOCKED_STATIC_FILES.has(relLower)) {
      map.set(relLower, full);
    }
  }
  return map;
}

const STATIC_FILES = buildStaticFileMap();

function loadDotEnv() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key) process.env[key] = value;
  }
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

function createWrappedResponse(res) {
  return {
    status(code) {
      res.statusCode = code;
      return this;
    },
    setHeader(name, val) {
      res.setHeader(name, val);
    },
    json(payload) {
      if (!res.getHeader('Content-Type')) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.end(JSON.stringify(payload));
    },
    end(body) {
      res.end(body);
    },
  };
}

loadDotEnv();

const server = http.createServer(async (req, res) => {
  setSecurityHeaders(res);

  let urlPath;
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }

  if (urlPath === '/api/analytics' || urlPath === '/Project/Portfolio/api/analytics') {
    loadDotEnv();
    try {
      await analyticsHandler(req, createWrappedResponse(res));
    } catch {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Internal server error' }));
    }
    return;
  }

  const rawRel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const relativePath = ROOT_CODE_ALIASES.has(rawRel.toLowerCase()) ? `code/${rawRel}` : rawRel;
  const segments = relativePath.split(/[\\/]+/);
  const topDir = (segments[0] || '').toLowerCase();

  // Block hidden dotfiles (.env, .git), backend/test dirs, and internal configs (case-insensitive for Windows)
  if (
    segments.some((seg) => seg.startsWith('.') || seg === '..') ||
    BLOCKED_TOP_DIRS.has(topDir) ||
    BLOCKED_STATIC_FILES.has(relativePath.toLowerCase())
  ) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }

  const safePath = STATIC_FILES.get(relativePath.toLowerCase());
  if (!safePath) {
    res.statusCode = 404;
    res.end('Not Found');
    return;
  }

  const ext = path.extname(safePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(safePath);
  const totalSize = stat.size;
  const rangeHeader = req.headers.range;

  res.setHeader('Content-Type', contentType);
  res.setHeader('Accept-Ranges', 'bytes');

  if (rangeHeader && totalSize > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
    if (match) {
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : totalSize - 1;
      if (!match[1] && match[2]) {
        start = Math.max(0, totalSize - Number(match[2]));
        end = totalSize - 1;
      }
      if (start < 0 || end >= totalSize || start > end) {
        res.statusCode = 416;
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        res.end();
        return;
      }
      res.statusCode = 206;
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(safePath, { start, end }).pipe(res);
      return;
    }
  }

  res.setHeader('Content-Length', String(totalSize));
  fs.createReadStream(safePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Portfolio server running at http://${HOST}:${PORT}/ (Creator: /creator.html)`);
});
