# 红队独立复审说明 · 尖烽决策透明化看板 v0.1.0

## 复审对象

- 仓库：任务环境中的 `mba_site`（相对路径；公开仓库，勿把本机绝对路径写入产物）
- 新增项目：`decision_board/`（构建产物 `decision_board/index.html`）
- 上线路由：`https://mba.rivenmu.cn:20001/decision_board`
- 数据根：`$CESIM_ROOT`（默认 `~/riven/workspace/cesim_jianfeng_shidai`；只读，禁止扫描 `archive/`）
- 构建产物 SHA-256：`f90428f66b9ca03ead914b66809f30843a5082fcb7a14865a9dd841be31d3c56`
- 数据 SHA-256：`f970c33259951417d9e63c1ef60882e48124777202eeddba8fb1ba6756cb4ce9`

## 本次改动范围（阶段一）

1. `decision_board/`：数据抽取脚本、R3 校准模型 JS 移植、无依赖 SVG 图表、单文件页面、构建/校验/e2e 脚本、截图与文档。
2. 根仓库接入：
   - `nginx.conf`：`/decision_board` 与 `/decision_board/` 路由
   - `deploy.sh`：复制 `index.html`、`assets/`、`favicon.svg` 到 `web/decision_board/`
   - `reports/index.html`：报告菜单新增第 4 个入口
   - 版本按 AGENTS.md 升至 `v0.11.30`（`MBA-Schedule.html`、`README.md`、`AGENTS.md`、通栏六页徽章、`tests/mobile.spec.mjs`）并同步 `tests/reports.spec.mjs`

**复审边界**：复审全程只读，未修改文件、未执行 `deploy.sh`、未触碰 `sim.cesim.com` 表单；API/数据库/其他页面数据未改。

## 首轮红队意见整改（2026-12-25）

1. **平台读回口径**：`sync_data.py` 从 `2358` 平台读回原文解析 `meta.platform_readback`，写入团队列 v1.1 = **4,645**、个人列 v1.2 = **4,596**；`app.js` 状态卡改用该字段，43 行表脚注注明冻结表模型取整值（4,644 / 4,594）与平台实见值的区别。`verify.py` 增加读回值断言，`e2e_check.cjs` 增加状态卡 4,645 / 4,596 断言。
2. **图表细节**：折线图右边距 `18 → 28`，消除“正式 R2”标签裁边；直方图对宽度不足 22px 的窄柱隐藏柱顶计数（保留悬停 tooltip），消除 250–300€ 区间数字重叠。
3. **测试标签与脱敏**：高增路线断言改为路线 C 的 65,554；README 的内网主机示例改为 `<server-host>`；`verify.py` 增补 11 位手机号扫描（先排除 64 位 SHA-256 十六进制串，避免误报）。
4. **全量回归**：Playwright 全量 `151 passed`（现有套件实际 151 项；旧文档标称 148 项），API `13 passed`。

## 建议复审重点

1. **数据真值**：对照 `results-r01.xls` / `results-r02.xls`、R3 字段 JSON 与三份 `roundF03_决策表_v1.*.md`，抽查页面 KPI、R2 十队横截面、R3 43 行变动。
2. **状态与口径**：确认页面没有把 R3 v1.1/v1.2 写成实结；核实团队列 v1.1 平台实见 **4,645**（模型基准 4,644）、个人列 v1.2 平台实见 **4,596**（模型基准 4,594）、红队 CONDITIONAL PASS、`CURRENT.md` v1.0 冲突的标注。
3. **模型一致性**：核对 `src/model.js` 与 `r3_calibrated_model.py` 的公式、常数、迭代；六情景/六预设与 `r3_v12_model_output_20261224.txt` 对账。
4. **真值与推演区分**：实结真值 / 冻结送审 / 模型情景 / 预测概率区间四类标签是否清楚；模型局限 10 条是否覆盖主要不确定性。
5. **脱敏与红线**：页面与数据是否含绝对路径、内网 IP、账号、API key、Cookie、邮箱、手机号、个人标识等；`verify.py` 的敏感模式扫描是否可信。
6. **前端质量**：桌面 1440/1024 与移动 390/360 无控制台报错、无横向溢出、交互联动有效；截图在 `decision_board/screenshots/`。
7. **部署安全**：`nginx.conf` / `deploy.sh` 改动最小且不会覆盖其他路由或 `web/assets`；报告菜单与测试改动是否合理；版本同步是否完整。
8. **数据同步可重跑性**：`sync_data.py` 只读白名单文件，输出稳定；上线前刷新流程是否清晰。

## 复现命令（只读）

```bash
cd mba_site
python3 decision_board/scripts/verify.py
NODE_PATH="$PWD/tests/node_modules" \
  node decision_board/scripts/e2e_check.cjs
cd tests && npx playwright test --reporter=line
cd ../api && npm test
cd ..
python3 scripts/sync_site_shell.py --check
python3 scripts/check_tokens.py
bash -n deploy.sh
```

数据重跑（仅在需要刷新快照时；会更新 `generated_at`）：

```bash
PY="${CESIM_ROOT:-$HOME/riven/workspace/cesim_jianfeng_shidai}/工具/cesim-cheat/cesimAnalyze/.venv/bin/python"
"$PY" \
  decision_board/scripts/sync_data.py
python3 decision_board/build.py
python3 decision_board/scripts/verify.py
```

## 当前验证结果

- `verify.py`：PASS · 178 checks, 0 failures
- `e2e_check.cjs`：PASS · 71 checks, 0 failures（`screenshots/e2e_report.json`，2026-12-25 01:16）
- `npx playwright test`：**151 passed**（全量；含报告入口与 `v0.11.30` 版本用例）
- `cd api && npm test`：**13 passed, 0 failed**
- `sync_site_shell.py --check`：ok（v0.11.30）；`check_tokens.py`：ok；`bash -n deploy.sh`：通过
- 截图：`desktop_1440_{hero,overview,lineage,competitors,sandbox,sandbox_usfail,model}.png`、`mobile_390_{hero,overview,sandbox}.png`、`mobile_360_hero.png`

## 最终独立复审结论

红队审核员于 2026-12-25 对整改后的版本完成最终只读复核：**`PASS`**。首轮 `CONDITIONAL PASS` 提出的上线前必须项与可选改进项均已闭环；产物的内存重拼哈希、23 份来源哈希、模型对账、隐私扫描及全量回归证据一致，无阻断上线问题，可进入提交与部署流程。

## 已知待核实 / 未决

- R3 官方 Results 未出，页面所有 R3 数字为送审/情景；后续若已结算需刷新数据快照
- `CURRENT.md` 仍写 v1.0，与平台实见冲突，已标注待核实
- 根仓库工作区有多个其他线程留下的未跟踪文件，提交时必须按路径挑选，严禁 `git add -A`
- 本复审只读：请勿修改文件或触发生效部署；给出 PASS / CONDITIONAL PASS / FAIL 与具体问题即可

## 复审结论请包含

- 结论（PASS / CONDITIONAL PASS / FAIL）
- 逐项核对结果与发现的问题（附文件/行号或数据证据）
- 上线前必须修复项与可选改进项
