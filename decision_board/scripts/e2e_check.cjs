#!/usr/bin/env node
/*
 * 无头验收 + 交付截图。
 * 依赖：Playwright（mba_site/tests/node_modules）与本机 Chrome。
 * 运行：NODE_PATH=$(cd .. && pwd)/tests/node_modules node scripts/e2e_check.cjs
 * 可选：PREVIEW_URL=http://127.0.0.1:8765/decision_board/index.html 跳过内置预览服务。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const SHOTS = path.join(ROOT, 'screenshots');
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
let baseUrl = process.env.PREVIEW_URL || '';
const results = { startedAt: new Date().toISOString(), url: baseUrl, checks: [], screenshots: [] };
let failCount = 0;

function check(cond, label, detail) {
  results.checks.push({ label, ok: !!cond, detail: detail == null ? '' : String(detail) });
  if (!cond) {
    failCount += 1;
    console.error(`  FAIL  ${label}${detail ? ' :: ' + detail : ''}`);
  } else {
    console.log(`  ok    ${label}`);
  }
}

function waitForServer(url, timeoutMs = 8000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get(url, (res) => { res.resume(); resolve(); });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) reject(new Error('preview server timeout'));
        else setTimeout(attempt, 120);
      });
    };
    attempt();
  });
}

async function text(page, selector) {
  return (await page.locator(selector).innerText()).replace(/\s+/g, ' ').trim();
}

async function newPage(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('REQFAIL ' + r.url()));
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(550);
  return { page, errors };
}

function pickFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port;
      srv.close(() => resolve(port));
    });
  });
}

async function functionalDesktop(browser) {
  console.log('\n[Desktop 1440 · 数据 / 交互]');
  const { page, errors } = await newPage(browser, 1440, 1000);

  check((await page.title()).includes('决策透明化看板'), '页面标题');
  check(await page.locator('#statusGrid .status-card').count() === 6, '状态卡 6 张');
  const statusGrid = await text(page, '#statusGrid');
  check(statusGrid.includes('v1.1 · 平台派生 4,645'), '团队列平台实见 4,645');
  check(statusGrid.includes('v1.2 · 平台派生 4,596'), '个人列平台实见 4,596');
  check(await page.locator('#kpiGrid .kpi-card').count() === 8, '总览 KPI 8 张');
  check(await page.locator('#lineageList .lineage-item').count() === 8, '决策链路 8 步');
  check(await page.locator('#versionRail .v-pill').count() === 7, '版本库 7 节点');
  check(await page.locator('#rowsBody tr').count() === 43, '43 行冻结表');
  check(await page.locator('#teamBody tr').count() === 10, '同市场 10 队表');
  check(await page.locator('#forecastBody tr').count() === 7, '竞对预测 7 行');
  check(await page.locator('#formulaGrid .formula-card').count() === 8, '模型公式 8 张');
  check(await page.locator('#sourcesTable tbody tr').count() === 23, '来源登记 23 份');
  check(await page.locator('#presetBar .preset-btn').count() === 6, '沙盘预设 6 个');
  check(await page.locator('#scenarioSelect option').count() === 6, '六情景下拉');
  check(await page.locator('#sandboxDetail .detail-item').count() === 10, '沙盘明细 10 项');

  const hero = await text(page, '#heroStats');
  check(hero.includes('3,471.01') && hero.includes('1,592.13') && hero.includes('4,594.15'), 'Hero 关键真值', hero);
  const kpi = await text(page, '#kpiGrid');
  check(kpi.includes('13,667.72') && kpi.includes('34.06') && kpi.includes('16.09') && kpi.includes('19.91'), '总览 KPI 真值');
  const sandbox0 = await text(page, '#sandboxKpis');
  check(sandbox0.includes('4,594.15') && sandbox0.includes('2,478.86'), '沙盘初始 v1.2 基准', sandbox0.slice(0, 120));
  check((await text(page, '#riskBanner')).includes('零短贷'), '沙盘初始零短贷');
  check(await page.locator('#showBaseline').isChecked(), '对比基线开关默认开');
  check((await page.locator('#priceCurve svg').textContent()).includes('v1.2 基准'), '价格曲线含基线标记');

  // Trajectory tabs
  await page.locator('[data-traj="roe"]').click();
  check((await text(page, '#trajectoryTitle')).includes('ROE'), '轨迹指标切换 ROE');
  await page.locator('[data-traj="cumulative"]').click();
  check((await text(page, '#trajectoryTitle')).includes('累计收益'), '轨迹指标切回累计');

  // Versions
  await page.locator('[data-version="r3_v11"]').click();
  check((await text(page, '#versionDetail')).includes('4,643.50'), '版本 v1.1 模型净利');
  await page.locator('[data-version="r2_v10"]').click();
  check((await text(page, '#versionDetail')).includes('1,709.23'), '版本 R2 模型净利');
  check(await page.locator('#versionDetail details.vd-fields').count() === 1, 'R2 展开 27 行字段');
  await page.locator('[data-version="r1_v07"]').click();
  check((await text(page, '#versionDetail')).includes('1,291.87'), '版本 R1 模型净利');
  await page.locator('[data-version="r3_v12"]').click();
  check((await text(page, '#versionDetail')).includes('4,594.15'), '切回 v1.2 详情');

  // Rows filter / search
  await page.locator('[data-row-filter="可填"]').click();
  check(await page.locator('#rowsBody tr').count() === 39, '筛选可填 = 39 行');
  await page.locator('[data-row-filter="changed"]').click();
  check(await page.locator('#rowsBody tr').count() === 4, '筛选有变动 = 4 行（含 v1.0→v1.1 的 #25）');
  await page.locator('[data-row-filter="all"]').click();
  await page.locator('#rowsSearch').fill('长贷');
  check(await page.locator('#rowsBody tr').count() === 1, '搜索「长贷」= 1 行');
  await page.locator('#rowsSearch').fill('');
  check(await page.locator('#rowsBody tr').count() === 43, '清空搜索恢复 43 行');

  // Routes tabs
  await page.locator('[data-route-scen="需求高增（美国900/990）"]').click();
  check((await text(page, '#routesBody')).includes('65,554'), '路线高增 C R1–R7 65,554');
  await page.locator('[data-route-scen="需求衰退/价格战"]').click();
  check((await text(page, '#routesBody')).includes('32,642'), '路线衰退 A R1–R7 32,642');
  await page.locator('[data-route-scen="基准"]').click();

  // Sandbox presets
  await page.locator('[data-preset="usfail"]').click();
  await page.waitForTimeout(160);
  check((await text(page, '#sandboxKpis')).includes('528.39'), '预设美国失效净利 528.39');
  check((await text(page, '#riskBanner')).includes('1,984.48'), '预设美国失效短贷 1,984.48');
  await page.locator('[data-preset="p130"]').click();
  await page.waitForTimeout(160);
  check((await text(page, '#sandboxKpis')).includes('4,289.76'), '预设 P130 净利 4,289.76');
  await page.locator('[data-preset="v12"]').click();
  await page.waitForTimeout(160);
  check((await text(page, '#sandboxKpis')).includes('4,594.15'), '预设切回 v1.2');

  // Slider + number sync
  await page.locator('#controlsBody input[type="range"][data-key="price_p_fi"]').evaluate((el) => {
    el.value = 300; el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.waitForTimeout(140);
  check(!(await text(page, '#sandboxKpis')).includes('4,594.15'), '拖动 P 芬兰价格联动');
  check(await page.locator('#controlsBody input[type="number"][data-key="price_p_fi"]').inputValue() === '300', '滑块同步数字框');

  // Expand marketing, set R US ad = 0
  const marketing = page.locator('.ctrl-section', { hasText: '营销 / 质量管控' });
  check(!(await marketing.getAttribute('open')), '营销分组默认折叠');
  await marketing.locator('summary').click();
  const adNum = page.locator('#controlsBody input[type="number"][data-key="ad_r_us"]');
  await adNum.fill('0');
  await adNum.dispatchEvent('change');
  await page.waitForTimeout(140);
  check((await text(page, '#sandboxKpis')).includes('3,584.50'), 'P=300 且 R 美国广告=0 时净利 3,584.50');

  // Reset
  await page.locator('#resetSandbox').click();
  await page.waitForTimeout(160);
  check((await text(page, '#sandboxKpis')).includes('4,594.15'), '重置 v1.2');
  check(await page.locator('#controlsBody input[type="number"][data-key="price_p_fi"]').inputValue() === '270', '重置价格 270');

  // Scenario select + scenario bars
  await page.locator('#scenarioSelect').selectOption('us_fail');
  await page.waitForTimeout(140);
  check((await text(page, '#riskBanner')).includes('1,984.48'), '下拉切换美国失效');
  await page.locator('#scenarioSelect').selectOption('headwind');
  await page.waitForTimeout(140);
  check((await text(page, '#sandboxKpis')).includes('3,052.47'), '下拉切换逆风 3,052.47');
  await page.locator('#scenarioBars [data-scen="base_fi700"]').click();
  await page.waitForTimeout(140);
  check((await text(page, '#sandboxKpis')).includes('4,594.15'), '情景条切换回基准');

  // bidWon toggle
  await page.locator('#bidWon').check();
  await page.waitForTimeout(160);
  const bidKpi = await text(page, '#sandboxKpis');
  check(bidKpi.includes('4,575.74') && bidKpi.includes('3,580.45'), '大客户中标联动净利/现金', bidKpi.slice(0, 90));
  check((await text(page, '#sandboxDetail')).includes('中标 是'), '明细显示中标 是');
  await page.locator('#bidWon').uncheck();
  await page.waitForTimeout(140);
  check((await text(page, '#sandboxKpis')).includes('4,594.15'), '取消中标回到基准');

  // Baseline toggle
  await page.locator('#showBaseline').uncheck();
  await page.waitForTimeout(140);
  check(!(await page.locator('#priceCurve svg').textContent()).includes('v1.2 基准'), '关闭基线标记后价格曲线无标记');
  await page.locator('#showBaseline').check();
  await page.waitForTimeout(140);
  check((await page.locator('#priceCurve svg').textContent()).includes('v1.2 基准'), '重开基线标记');

  // Tooltip
  const dot = page.locator('#trajectoryChart circle[data-tip]').last();
  await dot.scrollIntoViewIfNeeded();
  await dot.hover();
  await page.waitForTimeout(80);
  check(await page.locator('#chartTip').evaluate((el) => el.classList.contains('show') && el.textContent.length > 4), '图表悬停出现 tooltip');
  await page.mouse.move(4, 4);
  await page.waitForTimeout(80);
  check(!(await page.locator('#chartTip').evaluate((el) => el.classList.contains('show'))), '移出后 tooltip 隐藏');

  // Resize
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.waitForTimeout(360);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '1024 宽无页面横向溢出');
  check(await page.locator('#trajectoryChart svg').count() === 1 && await page.locator('#cashBridge svg').count() === 1, 'resize 后重绘图表');
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForTimeout(360);
  check(errors.length === 0, '桌面控制台无报错', errors.join(' | '));
  await page.close();
}

async function functionalMobile(browser, width) {
  console.log(`\n[Mobile ${width} · 布局 / 交互]`);
  const { page, errors } = await newPage(browser, width, 844);
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    controlsCols: getComputedStyle(document.querySelector('.controls-grid')).gridTemplateColumns,
    kpiCols: getComputedStyle(document.querySelector('#sandboxKpis')).gridTemplateColumns,
  }));
  check(dims.scrollWidth <= dims.innerWidth + 1, `${width} 宽无页面横向溢出`, JSON.stringify(dims));
  check(dims.controlsCols.split(' ').length === 1, `${width} 宽控件单列`, dims.controlsCols);
  check(await page.locator('#rowsBody tr').count() === 43, `${width} 宽 43 行表加载`);
  check(await page.evaluate(() => {
    const wrap = document.querySelector('#rowsTable').closest('.table-wrap');
    return wrap.scrollWidth > wrap.clientWidth;
  }), `${width} 宽宽表在自身容器内横向滚动`);
  await page.locator('[data-preset="usfail"]').click();
  await page.waitForTimeout(180);
  check((await text(page, '#riskBanner')).includes('1,984.48'), `${width} 宽美国失效预警可见`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width} 宽交互后仍无溢出`);
  check(errors.length === 0, `${width} 宽控制台无报错`, errors.join(' | '));
  await page.close();
}

async function captureScreenshots(browser) {
  console.log('\n[截图 · 交付证据]');
  fs.mkdirSync(SHOTS, { recursive: true });
  const hideFixed = '.site-head,.to-top,.top-progress{display:none!important}';

  const d = await newPage(browser, 1440, 1000);
  await d.page.screenshot({ path: path.join(SHOTS, 'desktop_1440_hero.png') });
  results.screenshots.push('desktop_1440_hero.png');
  await d.page.addStyleTag({ content: hideFixed });
  for (const [id, name] of [
    ['overview', 'desktop_1440_overview.png'],
    ['lineage', 'desktop_1440_lineage.png'],
    ['competitors', 'desktop_1440_competitors.png'],
    ['model', 'desktop_1440_model.png'],
  ]) {
    await d.page.locator('#' + id).screenshot({ path: path.join(SHOTS, name) });
    results.screenshots.push(name);
  }
  await d.page.locator('#sandbox').screenshot({ path: path.join(SHOTS, 'desktop_1440_sandbox.png') });
  results.screenshots.push('desktop_1440_sandbox.png');
  await d.page.locator('[data-preset="usfail"]').click();
  await d.page.waitForTimeout(220);
  await d.page.locator('#sandbox').screenshot({ path: path.join(SHOTS, 'desktop_1440_sandbox_usfail.png') });
  results.screenshots.push('desktop_1440_sandbox_usfail.png');
  await d.page.close();

  const m = await newPage(browser, 390, 844);
  await m.page.screenshot({ path: path.join(SHOTS, 'mobile_390_hero.png') });
  results.screenshots.push('mobile_390_hero.png');
  await m.page.addStyleTag({ content: hideFixed });
  await m.page.locator('#overview').screenshot({ path: path.join(SHOTS, 'mobile_390_overview.png') });
  results.screenshots.push('mobile_390_overview.png');
  await m.page.locator('#sandbox').screenshot({ path: path.join(SHOTS, 'mobile_390_sandbox.png') });
  results.screenshots.push('mobile_390_sandbox.png');
  await m.page.close();

  const s = await newPage(browser, 360, 800);
  await s.page.screenshot({ path: path.join(SHOTS, 'mobile_360_hero.png') });
  results.screenshots.push('mobile_360_hero.png');
  await s.page.close();
}

async function main() {
  let server = null;
  let tmpDir = null;
  if (!process.env.PREVIEW_URL) {
    const port = await pickFreePort();
    baseUrl = `http://127.0.0.1:${port}/decision_board/index.html`;
    results.url = baseUrl;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'decision_board_preview_'));
    fs.symlinkSync(ROOT, path.join(tmpDir, 'decision_board'), 'dir');
    server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', tmpDir], { stdio: 'ignore' });
    await waitForServer(baseUrl);
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: CHROME });
    await functionalDesktop(browser);
    await functionalMobile(browser, 390);
    await functionalMobile(browser, 360);
    await captureScreenshots(browser);
  } finally {
    if (browser) await browser.close();
    if (server) server.kill('SIGTERM');
    if (tmpDir) fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  results.finishedAt = new Date().toISOString();
  results.failCount = failCount;
  results.passed = failCount === 0;
  fs.mkdirSync(SHOTS, { recursive: true });
  fs.writeFileSync(path.join(SHOTS, 'e2e_report.json'), JSON.stringify(results, null, 2));
  console.log(`\n${failCount === 0 ? 'PASS' : 'FAIL'} · ${results.checks.length} checks, ${failCount} failures`);
  if (failCount) process.exitCode = 1;
}

main().catch((err) => {
  console.error('E2E crashed:', err);
  process.exit(2);
});
