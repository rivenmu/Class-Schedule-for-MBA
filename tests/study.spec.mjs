import { test, expect } from '@playwright/test';
import { startServer } from './scripts/lib.mjs';

// 会计页的顶层块靠 .wrap>* 的 margin:auto 居中在 1200 栏里。
// 任何一个顶层块写了 margin 简写，auto 就被覆盖成 0，宽屏上整块贴到左边界——
// v0.10.2 之前 .view-head / .railwrap / .hintbar / .resume / .wronghome / .notice 全是这样，
// 只有宽视口才看得出来，所以用 1440 视口守住这条不变量。
let SERVER = null;

test.beforeAll(async () => { SERVER = await startServer(0); });
test.afterAll(async () => { if (SERVER) await SERVER.close(); });

const URL = () => `http://127.0.0.1:${SERVER._port}/study/index.html`;

function offCenter(page) {
  return page.evaluate(() => {
    const wrap = document.querySelector('#app');
    const wr = wrap.getBoundingClientRect();
    return [...wrap.children]
      .filter((el) => {
        const pos = getComputedStyle(el).position;
        return pos !== 'absolute' && pos !== 'fixed' && el.getBoundingClientRect().width > 0;
      })
      .map((el) => {
        const r = el.getBoundingClientRect();
        return {
          block: String(el.className || el.tagName),
          left: Math.round(r.left - wr.left),
          right: Math.round(wr.right - r.right),
        };
      })
      .filter((x) => Math.abs(x.left - x.right) > 1);
  });
}

test('每个视图的顶层块都居中在 1200 栏里', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mba-class', 'quanji');
    // 留一笔错题，让首页的错误提示条 .wronghome 也进入断言范围
    localStorage.setItem('acct_sort_v1', JSON.stringify({ v: 2, xp: 0, best: 0, practiceWrong: ['S1'], at: Date.now() }));
  });

  const screens = [
    ['首页', null],
    ['开卷速查', ['[data-nav="guide"]']],
    ['数字快答', ['[data-start="num"]']],
    ['关键词抢答', ['[data-start="quiz"]']],
    ['分拣练习', ['[data-start="drill"]']],
    ['报表找错·选题', ['[data-start="audit"]']],
    ['报表找错·做题', ['[data-start="audit"]', '[data-audit-paper]']],
  ];

  for (const [label, steps] of screens) {
    await page.goto(URL(), { waitUntil: 'load' });
    await page.waitForTimeout(400);
    if (label === '首页') await expect(page.locator('.wronghome')).toHaveCount(1);
    for (const sel of steps || []) {
      await page.locator(`#app ${sel}`).first().click();
      await page.waitForTimeout(400);
    }
    expect(await page.locator('#app > *').count(), label).toBeGreaterThan(0);
    expect(await offCenter(page), label).toEqual([]);
  }
});
