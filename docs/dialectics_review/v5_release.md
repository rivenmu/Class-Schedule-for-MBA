# v5 全量重构 · 14 页发布记录

2026-12-25　｜　独立上线 `https://mba.rivenmu.cn:20001/dialectics_v5`（另 `/dialectics_v5/`）；旧 `https://mba.rivenmu.cn:20001/dialectics` 与 `dialectics/index.html` 保持原样（sha256 `4f55b9d58711cf79b452a163a24ee07b10caec567774c9d340706f16d1bfbb65`，231,338 bytes）。

## 交付范围

- 成品：[dialectics_v5/index.html](../../dialectics_v5/index.html) 单文件离线 HTML，内嵌三套字体、两张 still、MP4/WebM 循环视频；约 5.69 MB。
- 源码：`dialectics_v5/template.html`（01 / 13 基础页）+ `slides_extra.html`、`styles_extra.css`、`app_extra.js`（02–12、14 与总览/键盘），由 `python3 dialectics_v5/build.py` 构建。
- 14 页全部重构，保留原文章节顺序、事实、数据、引用与结论。
- 黑白相间：**浅色 5 页 = 02 / 04 / 07 / 10 / 12**（纸白/象牙、墨色字、克制的冰蓝/钛金）；**深色 9 页 = 01 / 03 / 05 / 06 / 08 / 09 / 11 / 13 / 14**（玄黑光学）。
- 视觉系统：Noto Serif SC 900 大标题、Space Grotesk 数字/英文、JetBrains Mono 标签；抽掉原先重复的玩法条/英文小标签，保留内容导航与底部结论。

## 交互与修正

- 01 奇点 / 按钮进入 02；总览 O 的 14 页可点选、当前页高亮；← → / PageUp / PageDown / Home / End 翻页。
- 02 三怪象切换；03 倒计时、A/B 计票、揭晓章、轮次切换；04「一般智力已接入」粒子注入 1×→10×；05 量变/温度两 tab 与滑杆、打字机；06 猜规律倒计时、热力揭晓、悬停浮点放大镜；07 三种模式（网格 / 织面 / 拟合）；08 三关选择 → 三维指标 → 雷达诊断；09 四项独立性开关压低碳基光环；10 四问切换；11 冷/暖温度切换；12 三副眼镜 tab；13 光刃拖动、归中融合、重新分离与循环视频；14 学术参考索引抽屉。
- 旧版 05 温度 tab 结论不随 tab 切换的缺陷已修（`s05Concl` 随面板与滑杆更新）。
- `s06` 的按钮与热力层曾共用 `s06-heat` class，已拆为 `s06-heatlayer`；控制条移出文案列后不再压住阶段结论。
- 13 页为分屏双色，右下全览号在最终版用 `mix-blend-mode:difference` 保持两半都可读。

## 本地验收（2026-12-25，1920×1080，ego-browser）

- 14 页逐页截图，contact sheet：[v5_full_contact_sheet.png](./v5_full_contact_sheet.png)；封面/13 两页的 v5 样板与视频细节见 [v5_sample.md](./v5_sample.md)。
- 自动交互已实测：02 第三行切换、03 计时与揭晓、04 点击注入、05 tab 2 + 温度滑杆、06 揭晓/猜规律/悬停、07 相对模式、08 三关出结果、09 四项开关到 20%、10 四问切换、11 温度开关、12 第三副眼镜、14 抽屉开/关、O 总览与 Escape、键盘 Home/← →/End。
- 13 页：初始为分屏；点击融合后 `is-fused`，视频 `paused=false`、1.6s 时 `currentTime≈1.6`，状态含 `has-video`；`重新分离` 脚本逻辑沿用 v5 样板。
- reduced-motion：封面标题、02、05、06、13 均直接落到最终可见状态；13 页视频 `display:none`、`paused=true`、不出现 `has-video`。
- 本地加载期间无 JS error / unhandledrejection（测试中误把封面按钮写成旧 id 属脚本自身错误，已按 `singBtn` 重测通过）。

## 上线核验（2026-12-25）

- 提交 `e104529` 已推送 `origin` 与 `server`；`10.0.0.2:/opt/mba-deploy` 执行 `bash deploy.sh`，`mba-schedule-web` 重建启动，`mba-schedule-api` Running，`http://127.0.0.1:7899/api/health` 返回 `{"ok":true}`。
- 线上 `https://mba.rivenmu.cn:20001/dialectics_v5` 与 `/dialectics_v5/` 均 HTTP 200、5,690,241 bytes，sha256 `e17dbfd044112c0f90b6f60933e4dd968a7006fd8fc84df811352637add93824`，与本地 `dialectics_v5/index.html` 一致。
- 线上旧版 `https://mba.rivenmu.cn:20001/dialectics` HTTP 200、231,338 bytes，sha256 `4f55b9d58711cf79b452a163a24ee07b10caec567774c9d340706f16d1bfbb65`，与发布前一致。
- 生产浏览器实测：标题为「当 AI 接管答案，我们还需要哲学吗？ · 自然辩证法」，14 页全部加载，字体 `loaded`，无 JS error；封面点奇点进入 02；总览直接跳 06 后揭晓热力图与控制按钮正常。
- 自动化：`tests` Playwright 151/151 通过（先补齐本机缺失的 chromium_headless_shell-1234）；`api` 单测 13/13；`sync_site_shell --check`、`check_tokens.py`、`embed_fonts.py --check`、`sync_countdown_data.mjs --check`、`node --check dialectics_v5/app_extra.js` 全部通过。

## 已知边界

- Blender 静帧/体积 hero 只覆盖 01 封面与 13 莫比乌斯环；10 的棱镜是页面内 SVG 矢量光路，不是 Blender 玻璃材质渲染。其余页面为 CSS/canvas 动画。
- 线上验收以发布后的路由、内容哈希与新旧两版并存检查为准；版本号随本次发布升到 `v0.11.29`。