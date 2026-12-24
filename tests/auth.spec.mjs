// 登录胶水：未配置 Logto 只 toast；登录后进入云卡槽；登出回本机卡槽。
import { test, expect } from '@playwright/test';
import { startServer, APP_URL, seedLocalSlot } from './scripts/lib.mjs';

let SERVER = null;
async function appUrl() { if (!SERVER) SERVER = await startServer(0); return APP_URL(SERVER); }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fakeJwt = (claims = {}) => `${b64({ alg: 'none' })}.${b64({ sub: 'tester01', ...claims })}.x`;
const slot = { id: 'c1', name: '我的课表', updatedAt: new Date().toISOString(), classId: 'quanji' };

async function gotoAuthed(page, list = [slot], claims = {}) {
  const jwt = fakeJwt(claims);
  await page.addInitScript((t) => {
    try {
      sessionStorage.setItem('mba-disclaimer-seen', '1');
      localStorage.setItem('mba-id-token', t);
      localStorage.setItem('mba-active-cloud:tester01', 'c1');
    } catch (e) {}
  }, jwt);
  await page.route('**/api/schemes**', (r) => {
    const u = new URL(r.request().url());
    if (r.request().method() === 'GET' && /\/schemes\/[^/]+$/.test(u.pathname)) {
      return r.fulfill({ json: { ...list[0], data: { classId: 'quanji', sem: 'fall2026', year: 2026, month: 8, selections: {}, electiveSel: { fall2026: {}, spring2025: {} }, filter: 'all' } } });
    }
    if (r.request().method() === 'GET') return r.fulfill({ json: list });
    return r.fulfill({ json: {} });
  });
  await page.goto(await appUrl(), { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
}

test.describe('cloud login glue', () => {
  test('unconfigured login toasts instead of navigating', async ({ page }) => {
    await seedLocalSlot(page);
    await page.goto(await appUrl(), { waitUntil: 'networkidle' });
    await expect(page.locator('#loginBtn')).toHaveText('登录');
    await page.locator('#loginBtn').click();
    await expect(page.locator('#shLoginModal')).toBeVisible();
    await page.locator('#shLoginGo').click();
    await expect(page.locator('#toast.show')).toContainText('Logto');
  });

  test('token enters cloud slot and shows logout state', async ({ page }) => {
    await gotoAuthed(page);
    await expect(page.locator('#loginBtn')).toHaveText('登出');
    await expect(page.locator('#userChip')).toContainText('tester01');
    await expect(page.locator('#schemeBody')).toContainText('我的课表');
    await expect(page.locator('#schemeBody')).toContainText('当前');
  });

  test('Chinese name in ID token renders without mojibake', async ({ page }) => {
    await gotoAuthed(page, [slot], { name: '白云帆' });
    await expect(page.locator('#userName')).toHaveText('白云帆');
    await expect(page.locator('#userInitial')).toHaveText('白');
  });

  test('logout returns to local slot panel', async ({ page }) => {
    await gotoAuthed(page);
    await page.locator('#loginBtn').click();
    await expect(page.locator('#loginBtn')).toHaveText('登录');
    await expect(page.locator('#schemeBody')).toContainText('本机卡槽');
  });
});
