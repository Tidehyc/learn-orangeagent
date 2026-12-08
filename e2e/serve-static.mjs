import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.PORT ?? 4173);
const BASE_PATH = '/learn-orangeagent';
const OUT_DIR = path.resolve(process.cwd(), 'out');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

function resolveFilePath(urlPath) {
  if (urlPath === BASE_PATH) {
    return { redirect: `${BASE_PATH}/` };
  }
  if (!urlPath.startsWith(`${BASE_PATH}/`)) {
    return null;
  }

  const relPath = decodeURIComponent(urlPath.slice(BASE_PATH.length));
  const safeRel = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
  let candidate = path.join(OUT_DIR, safeRel);

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, 'index.html');
  } else if (!fs.existsSync(candidate) && !path.extname(candidate)) {
    const asDirIndex = path.join(candidate, 'index.html');
    if (fs.existsSync(asDirIndex)) {
      candidate = asDirIndex;
    }
  }

  if (!candidate.startsWith(OUT_DIR) || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
    return null;
  }
  return { file: candidate };
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
  const resolved = resolveFilePath(url.pathname);

  if (!resolved) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  if ('redirect' in resolved) {
    res.writeHead(302, { Location: resolved.redirect });
    res.end();
    return;
  }

  const ext = path.extname(resolved.file).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] ?? 'application/octet-stream',
  });
  fs.createReadStream(resolved.file).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Static server listening on http://127.0.0.1:${PORT}${BASE_PATH}/`);
});
