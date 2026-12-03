import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  testMatch: /(mobile|auth|schemes|guest|countdown|reports|study)\.spec\.m?js$/,
  timeout: 30000,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:8765',
    headless: true,
    ignoreHTTPSErrors: true,
    viewport: { width: 390, height: 844 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 2,
    launchOptions: { args: ['--no-sandbox', '--disable-dev-shm-usage'] }
  },
  projects: [
    { name: 'mobile-390', testIgnore: /study\.spec\.mjs/, use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: 'mobile-375', testIgnore: /study\.spec\.mjs/, use: { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true } },
    { name: 'mobile-320', testIgnore: /study\.spec\.mjs/, use: { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true } },
    // 会计页宽视口布局只在 1440 跑一次：1200 栏居中在窄视口看不出来
    { name: 'desktop-1440', testMatch: /study\.spec\.mjs/, use: { viewport: { width: 1440, height: 900 } } }
  ]
});
