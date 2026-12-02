// prefs 自检: 覆盖写、用户隔离、载荷上限。假 pool，不碰真库。跑: npm test
const test = require('node:test');
const assert = require('node:assert');
const express = require('express');
const { makePrefsRouter, MAX_PREFS_BYTES } = require('./prefs');

function fakePool() {
  const rows = new Map(); // user_sub -> {data, updated_at}
  return {
    rows,
    async query(sql, p) {
      if (sql.startsWith('SELECT data, updated_at FROM user_prefs')) {
        const hit = rows.get(p[0]);
        return { rows: hit ? [{ data: hit.data, updated_at: hit.updated_at }] : [] };
      }
      if (sql.startsWith('INSERT INTO user_prefs')) {
        const data = JSON.parse(p[1]);
        rows.set(p[0], { data, updated_at: new Date().toISOString() });
        return { rows: [{ updated_at: rows.get(p[0]).updated_at }] };
      }
      throw new Error('unexpected sql: ' + sql);
    },
  };
}

function appWith(pool, sub) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => { req.userSub = sub; next(); });
  app.use('/api/prefs', makePrefsRouter(pool));
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });
}

async function req(server, method, path, body) {
  const port = server.address().port;
  const r = await fetch(`http://127.0.0.1:${port}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : { Accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, json: await r.json().catch(() => null) };
}

test('empty prefs returns null data', async () => {
  const server = await appWith(fakePool(), 'u1');
  const r = await req(server, 'GET', '/api/prefs');
  assert.equal(r.status, 200);
  assert.equal(r.json.data, null);
  server.close();
});

test('put then get round-trips and overwrites', async () => {
  const server = await appWith(fakePool(), 'u1');
  assert.equal((await req(server, 'PUT', '/api/prefs', { data: { classId: 'feiji' } })).status, 200);
  assert.deepEqual((await req(server, 'GET', '/api/prefs')).json.data, { classId: 'feiji' });
  await req(server, 'PUT', '/api/prefs', { data: { classId: 'jinrong' } });
  assert.deepEqual((await req(server, 'GET', '/api/prefs')).json.data, { classId: 'jinrong' });
  server.close();
});

test('users are isolated', async () => {
  const pool = fakePool();
  const s1 = await appWith(pool, 'u1');
  const s2 = await appWith(pool, 'u2');
  await req(s1, 'PUT', '/api/prefs', { data: { classId: 'feiji' } });
  assert.equal((await req(s2, 'GET', '/api/prefs')).json.data, null);
  s1.close(); s2.close();
});

test('rejects bad payloads and oversize', async () => {
  const server = await appWith(fakePool(), 'u1');
  assert.equal((await req(server, 'PUT', '/api/prefs', { data: [] })).status, 400);
  assert.equal((await req(server, 'PUT', '/api/prefs', { data: null })).status, 400);
  assert.equal((await req(server, 'PUT', '/api/prefs', { nope: 1 })).status, 400);
  const big = { classId: 'x'.repeat(MAX_PREFS_BYTES) };
  assert.equal((await req(server, 'PUT', '/api/prefs', { data: big })).status, 413);
  server.close();
});
