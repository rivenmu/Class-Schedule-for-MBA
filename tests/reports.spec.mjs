// 报告二级菜单：/reports 列出报告，辩证法 PPT 仍走 /dialectics（路由不变）。
import { test, expect } from '@playwright/test';
import { startServer } from './scripts/lib.mjs';

let SERVER = null;
async function root() {
  if (!SERVER) SERVER = await startServer(0);
  return `http://127.0.0.1:${SERVER._port}`;
}

test.describe('reports hub', () => {
  test('lists reports and links to the dialectics deck', async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.goto(`${await root()}/reports/index.html`, { waitUntil: 'networkidle' });

    await expect(page.locator('#reportList .report')).toHaveCount(1);
    const card = page.locator('#reportList .report').first();
    await expect(card.locator('h2')).toHaveText('自然辩证法 PPT');
    await expect(card).toHaveAttribute('href', '/dialectics');
    // 通栏：报告高亮
    await expect(page.locator('.sh-nav a.on')).toContainText('报告');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errs).toEqual([]);
  });

  test('home card leads to reports instead of the deck', async ({ page }) => {
    await page.goto(`${await root()}/home/index.html`, { waitUntil: 'networkidle' });
    const reportCard = page.locator('.grid .card', { hasText: '报告' }).first();
    await expect(reportCard).toHaveAttribute('href', '/reports');
    await expect(page.locator('.grid .card[href="/dialectics"]')).toHaveCount(0);
  });
});
