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

    await expect(page.locator('#reportList .report')).toHaveCount(5);
    const card = page.locator('#reportList .report').first();
    await expect(card.locator('h2')).toHaveText('自然辩证法 PPT');
    await expect(card).toHaveAttribute('href', '/dialectics');
    const v5 = page.locator('#reportList .report').nth(1);
    await expect(v5.locator('h2')).toHaveText('自然辩证法 PPT · v5 版');
    await expect(v5).toHaveAttribute('href', '/dialectics_v5');
    const deck = page.locator('#reportList .report').nth(2);
    await expect(deck.locator('h2')).toHaveText('数据模型与决策 PPT');
    await expect(deck).toHaveAttribute('href', '/decision_report');
    const hybrid = page.locator('#reportList .report').nth(3);
    await expect(hybrid.locator('h2')).toHaveText('数据模型与决策 · 立体版');
    await expect(hybrid).toHaveAttribute('href', '/decision_report/hybrid');
    const board = page.locator('#reportList .report').nth(4);
    await expect(board.locator('h2')).toHaveText('尖烽决策透明化看板');
    await expect(board).toHaveAttribute('href', '/decision_board');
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

  // 数据模型与决策课件：11 页、零报错、无横向溢出、零 IQAir、核心交互都能触发、零 pagetag 与黑话。
  test('decision report deck renders 11 pages and fires its interactions', async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`${await root()}/decision_report/index.html`, { waitUntil: 'load' });

    await expect(page.locator('.slide')).toHaveCount(11);
    await expect(page.locator('.pagetag')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/iqair/i);
    await expect(page.locator('#s01Line path').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

    // S02–S10 每页底部都有统一的人话结论条
    await expect(page.locator('.slide .takeaway-bar')).toHaveCount(9);

    const go = (n) => page.evaluate((i) => window.__deck.go(i), n);

    await go(1);
    await page.click('#s02DetailBtn');
    await expect(page.locator('#s02Detail')).toHaveClass(/on/);

    await go(2);
    await page.locator('#s03Left .mcard').first().click();
    await page.locator('#s03Right .mcard[data-k="0"]').click();
    await expect(page.locator('#s03Count')).toContainText('1 / 4');
    await expect(page.locator('#s03Wires path')).toHaveCount(1);
    await page.click('#s03Reveal');
    await expect(page.locator('#s03Wires path')).toHaveCount(4);
    await expect(page.locator('#s03Take')).not.toHaveClass(/dim/);

    await go(3);
    await page.click('#s04Mode button[data-m="grows"]');
    await page.locator('#s04Cases .ccard').first().click();
    await expect(page.locator('#s04PrevTitle')).toContainText('DJI');

    await go(4);
    await page.click('#s05Btn');
    await expect(page.locator('#s05Verdict')).not.toHaveClass(/dim/);

    await go(5);
    await page.click('#s06Btn');
    await expect(page.locator('#s06Callout')).toHaveClass(/on/);
    await page.click('#s06RightMode button[data-m="oct"]');
    await expect(page.locator('#s06FestHead')).toContainText('10 月抢跑');

    await go(6);
    await page.locator('#s07Period button').nth(2).click();
    await expect(page.locator('#s07Scope')).toContainText('2026-11-09');

    await go(8);
    await page.click('#s09Tab2');
    await expect(page.locator('#s09Pane2')).toHaveClass(/on/);
    await expect(page.locator('#s09Scope')).toContainText('品牌 TOP30');

    await go(9);
    await page.click('#s10Preset3');
    await expect(page.locator('#s10W3')).toHaveText('65%');
    await page.click('#s10RulesBtn');
    await expect(page.locator('#s10Rules')).toHaveClass(/on/);

    await go(10);
    await page.click('#s11Open');
    await expect(page.locator('#s11Drawer')).toHaveClass(/on/);

    // 去术语化与去冗余：旧页眉标签与黑话一个都不许出现
    const text = await page.evaluate(() => document.body.innerText);
    for (const word of ['Split', 'Morph', 'Timeline Scrub', 'skewness', '品牌归一化清单', '押涨', '押跌', '变异系数', '透支还债周']) {
      expect(text).not.toContain(word);
    }
    expect(errs).toEqual([]);
  });

});
