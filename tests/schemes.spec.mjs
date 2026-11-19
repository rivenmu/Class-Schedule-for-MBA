// 云卡槽：自动保存、切换、新建、删除。API 全部 mock。
import { test, expect } from '@playwright/test';
import { startServer, APP_URL } from './scripts/lib.mjs';

let SERVER = null;
async function appUrl() { if (!SERVER) SERVER = await startServer(0); return APP_URL(SERVER); }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fakeJwt = () => `${b64({ alg: 'none' })}.${b64({ sub: 'tester01' })}.x`;
const data = { classId: 'quanji', sem: 'fall2026', year: 2026, month: 8, selections: {}, electiveSel: { fall2026: {}, spring2025: {} }, filter: 'all' };
const A = { id: 'a', name: 'A 方案', updatedAt: new Date().toISOString(), classId: 'quanji', data };
const B = { id: 'b', name: 'B 方案', updatedAt: new Date().toISOString(), classId: 'quanji', data };

async function gotoCloud(page, { list = [A, B], active = 'a', onReq } = {}) {
  const jwt = fakeJwt();
  await page.addInitScript(({ t, a }) => {
    try {
      sessionStorage.setItem('mba-disclaimer-seen', '1');
      localStorage.setItem('mba-id-token', t);
      if (a) localStorage.setItem('mba-active-cloud:tester01', a);
    } catch (e) {}
  }, { t: jwt, a: active });
  await page.route('**/api/schemes**', (r) => {
    if (onReq) { const out = onReq(r); if (out !== undefined) return out; }
    const u = new URL(r.request().url());
    if (r.request().method() === 'GET' && /\/schemes\/[^/]+$/.test(u.pathname)) {
      const id = u.pathname.split('/').pop();
      const it = list.find((x) => x.id === id) || list[0];
      return r.fulfill({ json: it });
    }
    if (r.request().method() === 'GET') return r.fulfill({ json: list });
    if (r.request().method() === 'PUT') return r.fulfill({ json: { id: 'a' } });
    if (r.request().method() === 'POST') return r.fulfill({ status: 201, json: { id: 'c' } });
    if (r.request().method() === 'DELETE') return r.fulfill({ json: { ok: true } });
    return r.fulfill({ json: {} });
  });
  await page.goto(await appUrl(), { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
}

test.describe('cloud slots', () => {
  test('change auto-saves to active slot', async ({ page }) => {
    const puts = [];
    await gotoCloud(page, { onReq: (r) => { if (r.request().method() === 'PUT') puts.push(r.request().postDataJSON()); return undefined; } });
    await page.selectOption('#classSelect', 'zonghe');
    await page.waitForTimeout(1600);
    expect(puts.length).toBeGreaterThan(0);
    expect(puts[0].data.classId).toBe('zonghe');
  });

  test('switch slot loads the other slot', async ({ page }) => {
    await gotoCloud(page);
    await page.locator('#schemeBody button[data-act="use"][data-id="b"]').click();
    await page.waitForTimeout(600);
    await expect(page.locator('#toast.show')).toContainText('B 方案');
  });

  test('new cloud slot posts and becomes active', async ({ page }) => {
    let posted = null;
    await gotoCloud(page, { onReq: (r) => { if (r.request().method() === 'POST') posted = r.request().postDataJSON(); return undefined; } });
    await page.locator('#schNew').click();
    await page.locator('#mName').fill('冲刺版');
    await page.locator('#mOk').click();
    await page.waitForTimeout(500);
    expect(posted.name).toBe('冲刺版');
  });

  test('delete cloud slot calls DELETE', async ({ page }) => {
    let deleted = false;
    await gotoCloud(page, { onReq: (r) => { if (r.request().method() === 'DELETE') deleted = true; return undefined; } });
    await page.locator('#schemeBody button[data-act="del"][data-id="b"]').click();
    await page.waitForTimeout(400);
    expect(deleted).toBe(true);
  });
});
