import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';

const ROOT = decodeURIComponent(new URL('../../', import.meta.url).pathname).replace(/\/$/,'');
const MIME = {'.html':'text/html; charset=utf-8','.htm':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.pdf':'application/pdf','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};

export function startServer(port = 0) {
  let resolvedPort = port;
  const server = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent((req.url || '/').split('?')[0]);
      if (p === '/api/study/online') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ online: 0, window_minutes: 15 }));
        return;
      }
      if (p === '/') p = '/index.html';
      const file = join(ROOT, p);
      const st = await stat(file);
      if (!st.isFile()) throw new Error('not a file');
      const data = await readFile(file);
      res.writeHead(200, { 'Content-Type': MIME[extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': data.length });
      res.end(data);
    } catch (e) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => {
    resolvedPort = server.address().port;
    const srv = Object.assign(server, { _port: resolvedPort });
    resolve(srv);
  }));
}

export async function seedLocalSlot(page) {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem('mba-disclaimer-seen', '1');
      localStorage.setItem('mba-local-slots', JSON.stringify({
        v: 1, activeId: 'L-test',
        slots: [{ id: 'L-test', name: '测试卡槽', updatedAt: Date.now(), data: {
          classId: 'quanji', sem: 'fall2026', year: 2026, month: 8,
          selections: {}, electiveSel: { fall2026: {}, spring2025: {} }, filter: 'all'
        } }]
      }));
    } catch (e) {}
  });
}

export function APP_URL(server) {
  const port = server && server._port ? server._port : 8765;
  return `http://127.0.0.1:${port}/MBA-Schedule.html`;
}
