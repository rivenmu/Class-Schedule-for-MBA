# 立体增强版构建

`decision_report/hybrid.html` 由 `decision_report/index.html` 注入 three.js 层生成，**不要手改产物**。

```bash
cd decision_report/hybrid
node build.mjs      # 读 ../index.html，写 ../hybrid.html
```

- 依赖：`decision_report/engine/node_modules`（three 0.160 + esbuild），通过 `nodePaths` 复用，不单独安装。
- 内容、文案、交互全部来自 plane 版；本目录只做三页立体图（s08 四季闭环 / s09 价格带 / s10 预算沙盘）与 `平面/立体` 切换。
- 改内容先改 `../index.html`，再重跑构建；改 3D 只改 `src/`。
