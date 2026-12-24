import { test, expect } from '@playwright/test';
import { startServer } from './scripts/lib.mjs';

let SERVER = null;
async function baseUrl() {
  if (!SERVER) SERVER = await startServer(0);
  return `http://127.0.0.1:${SERVER._port}`;
}
// 面板类用例直接从「已选过班」开始；首访选班单独测
async function gotoDash(page, query) {
  await page.addInitScript(() => { try { if (!localStorage.getItem('mba-class')) localStorage.setItem('mba-class', 'quanji'); } catch (e) {} });
  await page.goto(`${await baseUrl()}/countdown/index.html?${query}`, { waitUntil: 'networkidle' });
}

test.describe('countdown dashboard & homepage integration', () => {
  test('switches all 7 classes and persists selection', async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });

    await gotoDash(page, 'now=2026-12-02T11:30:00');

    const expected = [
      { id: 'feiji', blocks: '11', nextText: '12月3日' },
      { id: 'zonghe', blocks: '23', nextText: '12月5日' },
      { id: 'jinrong', blocks: '22', nextText: '12月5日' },
      { id: 'zhineng', blocks: '27', nextText: '12月5日' },
      { id: 'shuzihua', blocks: '28', nextText: '12月5日' },
      { id: 'quanji', blocks: '11', nextText: '12月10日' },
      { id: 'tuocan', blocks: '14', nextText: '12月2日' },
    ];

    for (const item of expected) {
      await page.locator(`.cpill[data-cid="${item.id}"]`).click();
      await expect(page.locator('#primaryNum')).toHaveText(item.blocks);
      await expect(page.locator('#tkDate')).toContainText(item.nextText);
      expect(page.url()).toContain(`class=${item.id}`);
    }

    // Reload without ?class= to verify localStorage persistence
    await gotoDash(page, 'now=2026-12-02T11:30:00');
    await expect(page.locator('.cpill.on')).toHaveAttribute('data-cid', 'tuocan');
    expect(errs).toEqual([]);
  });

  test('first visit asks for a class before showing the dashboard', async ({ page }) => {
    const root = await baseUrl();
    await page.goto(`${root}/countdown/index.html?now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('.sh-gate')).toBeVisible();
    await page.locator('.sh-gate-grid button[data-class="feiji"]').click();
    await expect(page.locator('.sh-gate')).toHaveCount(0);
    await expect(page.locator('.cpill.on')).toHaveAttribute('data-cid', 'feiji');
    expect(await page.evaluate(() => localStorage.getItem('mba-class'))).toBe('feiji');
  });

  test('time state machine handles upcoming, in-class, winter break, and courses-done', async ({ page }) => {
    const root = await baseUrl();

    // 1. Upcoming (quanji @ 2026-12-02 11:30)
    await page.goto(`${root}/countdown/index.html?class=quanji&now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('#tkStatusText')).toHaveText('距下次全班相聚');
    await expect(page.locator('#tkCourses')).toContainText('数据模型与决策');
    await expect(page.locator('#gradDays')).toHaveText('576');

    // 2. In-class (tuocan @ 2026-12-02 11:30)
    await page.goto(`${root}/countdown/index.html?class=tuocan&now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('#tkStatusText')).toHaveText('正在教室同行中');
    await expect(page.locator('#tkCaption')).toContainText('企业经营模拟');

    // 3. Winter break (quanji @ 2027-02-01 10:00)
    await page.goto(`${root}/countdown/index.html?class=quanji&now=2027-02-01T10:00:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('#tkStatusText')).toContainText('寒假休整');
    await expect(page.locator('#semBars .sem-box').first().locator('b')).toContainText('100%');
    await expect(page.locator('#tkDate')).toContainText('3月');

    // 4. Courses done (quanji @ 2027-09-15 10:00)
    await page.goto(`${root}/countdown/index.html?class=quanji&now=2027-09-15T10:00:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('#tkStatusText')).toHaveText('研一必修已收官');
    await expect(page.locator('#primaryNum')).toHaveText('0');
  });

  test('非集班 shows a third semester while other classes keep two', async ({ page }) => {
    const root = await baseUrl();

    await page.goto(`${root}/countdown/index.html?class=feiji&now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('.matrix-sem-head > span')).toHaveCount(3);
    await expect(page.locator('#semBars .sem-box')).toHaveCount(3);
    await expect(page.locator('#tlNodes .tl-node')).toHaveCount(5);
    await expect(page.locator('#reunionStats .rstat')).toHaveCount(4);
    await expect(page.locator('#progTotalBadge')).toHaveText('三学期必修');
    // 第三学期最后一轮全班必修：2026 秋课表 +364 天
    await expect(page.locator('#lastClassDate')).toHaveText('2027-12-05');
    // 12-03 精简：学期切换与课程明细、毕业日调整入口均已移除
    await expect(page.locator('#courseList')).toHaveCount(0);
    await expect(page.locator('#gradEditBtn')).toHaveCount(0);

    await page.goto(`${root}/countdown/index.html?class=quanji&now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('.matrix-sem-head > span')).toHaveCount(2);
    await expect(page.locator('#semBars .sem-box')).toHaveCount(2);
    await expect(page.locator('#tlNodes .tl-node')).toHaveCount(4);
    await expect(page.locator('#reunionStats .rstat')).toHaveCount(3);
  });

  test('clicking matrix day updates inline detail and has no overflow', async ({ page }) => {
    const root = await baseUrl();
    await gotoDash(page, 'class=quanji&now=2026-12-02T11:30:00');

    await page.locator('.mday[data-date="2026-09-10"]').click();
    await expect(page.locator('#dayDetail')).toContainText('2026-09-10');
    await expect(page.locator('#dayDetail')).toContainText('会计学');

    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(mobileOverflow).toBeLessThanOrEqual(1);

    await page.setViewportSize({ width: 1280, height: 860 });
    await page.waitForTimeout(150);
    const desktopOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(desktopOverflow).toBeLessThanOrEqual(1);
  });

  test('account chip logs in through the schedule page', async ({ page }) => {
    const root = await baseUrl();
    await gotoDash(page, 'class=quanji&now=2026-12-02T11:30:00');
    await expect(page.locator('#loginBtn')).toHaveText('登录');
    await page.locator('#loginBtn').click();
    await expect(page.locator('#shLoginModal')).toBeVisible();
    await expect(page.locator('#shLoginModal')).toContainText('姓名全拼');
    await expect(page.locator('#shLoginModal')).toContainText('身份证后四位');
    await page.locator('#shLoginGo').click();
    await page.waitForURL(/\/schedule\?login=1&from=/, { timeout: 5000 });
    expect(decodeURIComponent(page.url())).toContain('from=/countdown');
  });

  test('logged-in class comes back from /api/prefs', async ({ page }) => {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const jwt = `${b64({ alg: 'none' })}.${b64({ sub: 'tester01' })}.x`;
    await page.addInitScript((t) => { try { localStorage.setItem('mba-id-token', t); } catch (e) {} }, jwt);
    await page.route('**/api/prefs', (r) => r.fulfill({ json: { ok: true, data: { classId: 'zonghe' }, updated_at: null } }));
    await page.goto(`${await baseUrl()}/countdown/index.html?now=2026-12-02T11:30:00`, { waitUntil: 'networkidle' });
    await expect(page.locator('#loginBtn')).toHaveText('登出');
    await expect(page.locator('.sh-gate')).toHaveCount(0);
    await expect(page.locator('.cpill.on')).toHaveAttribute('data-cid', 'zonghe');
  });

  test('homepage shows 5 project cards with graduation days and zero errors', async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    const root = await baseUrl();
    await page.goto(`${root}/home/index.html`, { waitUntil: 'networkidle' });

    await expect(page.locator('.grid .card')).toHaveCount(5);
    const gradText = (await page.locator('#homeGradDays').textContent() || '').trim();
    expect(Number(gradText)).toBeGreaterThan(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    expect(errs).toEqual([]);
  });

  test('renders winter break divider and opens shareable poster modal', async ({ page }) => {
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e)));
    await gotoDash(page, 'class=quanji&now=2026-12-02T11:30:00');

    await expect(page.locator('.matrix-gap')).toContainText('寒假');
    await page.locator('#posterBtn').click();
    await expect(page.locator('#posterModal')).toBeVisible();

    const hasPixels = await page.evaluate(() => {
      const c = document.getElementById('posterCanvas');
      if (!c || c.width !== 900 || c.height !== 1200) return false;
      const d = c.getContext('2d').getImageData(120, 120, 1, 1).data;
      return d[3] > 0;
    });
    expect(hasPixels).toBe(true);

    await page.locator('#posterCloseBtn').click();
    await expect(page.locator('#posterModal')).toBeHidden();

    // 1080P desktop single-screen fit check (for 2-semester class)
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(100);
    const tlBottom = await page.evaluate(() => document.querySelector('.timeline-card').getBoundingClientRect().bottom);
    expect(tlBottom).toBeLessThanOrEqual(920);
    expect(errs).toEqual([]);
  });
});
