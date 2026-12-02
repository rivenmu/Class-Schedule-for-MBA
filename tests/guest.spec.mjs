// 游客本机卡槽：首次必须建槽；自动保存；旧 Cookie 草稿迁移。
import { test, expect } from '@playwright/test';
import { startServer, APP_URL, seedLocalSlot } from './scripts/lib.mjs';

let SERVER = null;
async function appUrl() { if (!SERVER) SERVER = await startServer(0); return APP_URL(SERVER); }
async function gotoNoSlot(page) {
  await page.addInitScript(() => { try { sessionStorage.setItem('mba-disclaimer-seen', '1'); } catch (e) {} });
  await page.goto(await appUrl(), { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
}
async function firstFallElective(page) {
  return page.evaluate(() => {
    const sem = SEMESTERS[state.sem] || SEMESTERS.fall2026;
    const c = sem.courses.find((x) => x.type === 'ele' || x.type === 'sum');
    return c ? c.id : null;
  });
}

test.describe('guest local slots', () => {
  test('first visit asks for class, then a slot, before editing', async ({ page }) => {
    await gotoNoSlot(page);
    // 统一通栏的选班门先出现；选完才轮到卡槽
    await expect(page.locator('.sh-gate')).toBeVisible();
    await page.locator('.sh-gate-grid button[data-class="feiji"]').click();
    await page.waitForTimeout(500);
    await expect(page.locator('#classSelect')).toHaveValue('feiji');
    await expect(page.locator('#modalContent')).toContainText('先选一个本机卡槽');
    await page.locator('#gNew').click();
    await page.waitForTimeout(400);
    await expect(page.locator('#schemeBody')).toContainText('我的课表');
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('mba-local-slots')));
    expect(st.slots.length).toBe(1);
  });

  test('toggle auto-saves into active local slot', async ({ page }) => {
    await seedLocalSlot(page);
    await page.goto(await appUrl(), { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const cid = await firstFallElective(page);
    await page.locator(`#checkBody input[data-cid="${cid}"]`).click();
    await page.waitForTimeout(900);
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('mba-local-slots')));
    expect(st.slots[0].data.electiveSel.fall2026[cid]).toBe(true);
  });

  test('legacy cookie draft migrates into a local slot', async ({ page, context }) => {
    const probe = await context.newPage();
    await seedLocalSlot(probe);
    await probe.goto(await appUrl(), { waitUntil: 'networkidle' });
    const cid = await firstFallElective(probe);
    await probe.close();
    await context.addCookies([{ name: 'mba_draft', value: encodeURIComponent(JSON.stringify({ v: 1, classId: 'quanji', sem: 'fall2026', sel: {}, ele: { fall2026: [cid], spring2025: [] } })), url: await appUrl() }]);
    await page.addInitScript(() => { try { localStorage.removeItem('mba-local-slots'); } catch (e) {} });
    await page.goto(await appUrl(), { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await expect(page.locator('#schemeBody')).toContainText('本机暂存');
    await expect(page.locator(`#checkBody input[data-cid="${cid}"]`)).toBeChecked();
  });

  test('corrupt local store degrades without blank page', async ({ page }) => {
    await page.addInitScript(() => {
      try { sessionStorage.setItem('mba-disclaimer-seen', '1'); localStorage.setItem('mba-local-slots', '%%broken%%'); } catch (e) {}
    });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(await appUrl(), { waitUntil: 'networkidle' });
    await expect(page.locator('#calGrid')).not.toBeEmpty();
    expect(errs).toEqual([]);
  });
});
