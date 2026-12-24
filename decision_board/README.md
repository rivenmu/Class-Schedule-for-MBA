# 尖烽决策透明化看板（decision_board）

`mba.rivenmu.cn` 学习区下的独立决策看板：把「尖烽时刻·末刻奇兵」的决策链路、版本沿革、竞对情报和 R3 交互沙盘放到一个页面，所有数字按**实结真值 / 冻结送审 / 模型情景 / 预测区间**显式分层，并标明来源文件、回合与口径。

## 当前状态

| 项 | 值 |
|---|---|
| 页面版本 | `v0.1.0` |
| 数据快照 | `data_cutoff = 2026-12-25 00:05`，`generated_at = 2026-12-25 01:16` |
| 构建产物 | `decision_board/index.html`（单文件，291,911 bytes，内联 CSS/JS/数据；无外链脚本） |
| 产物 SHA-256 | `f90428f66b9ca03ead914b66809f30843a5082fcb7a14865a9dd841be31d3c56` |
| 数据 SHA-256 | `f970c33259951417d9e63c1ef60882e48124777202eeddba8fb1ba6756cb4ce9`（`data/site_data.json`） |
| 预检 | `verify.py` 178 项通过；`e2e_check.cjs` 71 项通过；全量 Playwright 151 项、API 单测 13 项通过 |
| 复审 | 红队审核员独立只读复审 **PASS**（2026-12-25）；首轮意见已全部整改闭环，无阻断上线问题 |
| 部署 | 通过 `nginx.conf` 的 `/decision_board` 路由与 `deploy.sh` 发布到 `web/decision_board/`，不新增服务、不改 API/数据库 |
| 根仓库版本 | 随本次接入改动升至 `v0.11.30`（`MBA-Schedule.html`、`README.md`、`AGENTS.md`、通栏徽章与测试同步） |

对应路由：`https://mba.rivenmu.cn:20001/decision_board`（无斜杠与带斜杠均可）。复用学习区现有公开静态站与统一通栏审美，不新增服务、不改数据库、不改 API。

## 目录

```
decision_board/
├── index.html                 # 构建产物（部署时复制到 web/decision_board/index.html）
├── build.py                   # 模板 + CSS + JS + 数据 → 单文件 index.html
├── favicon.svg
├── assets/                    # fonts.css、fonts/*.woff2、logo.svg（部署时整目录复制）
├── data/
│   └── site_data.json         # 由 sync_data.py 生成的数据快照
├── docs/
│   └── redteam_review_brief.md
├── screenshots/               # e2e 截图与 e2e_report.json
├── scripts/
│   ├── sync_data.py           # 只读取数 → site_data.json（可重跑）
│   ├── verify.py              # 数据真值 / JS 模型 / 构建产物三层校验
│   └── e2e_check.cjs          # Playwright 端到端与视觉溢出检查
└── src/
    ├── template.html          # 页面骨架
    ├── styles.css             # MBA 学习区 token 对齐的样式
    ├── model.js               # 校准近似模型 JS 移植（与 r3_calibrated_model.py 逐式对应）
    ├── charts.js              # 无依赖 SVG 图表
    └── app.js                 # 全部渲染与沙盘交互
```

## 页面结构

1. **总览**：战略底线（稳前 4 + 绝不财务崩溃 > 争第 1）、R3 当前状态、8 个核心 KPI、R1–R2 累计轨迹（累计收益/净利/营收/现金/ROE/ROCE/EBIT 率/利率 8 指标切换）。
2. **决策链路**：官方前景 → 参数校准 → 候选方案 → 外部核验 → 红队复核 → 委托人拍板 → 平台执行 → 结算复盘的 8 步链路；7 个版本节点；R3 43 行冻结表（搜索/状态筛选/变动高亮）；R2 利润偏差桥。
3. **竞对情报**：同市场（114）10 队横截面与 R1–R2 曲线、头号对手 GoGoGo 高亮、下年厂房/新增产能口径、三队扩产 CapEx、7 组竞对预测（附概率与假设）、R4–R7 三路线、跨 31 市场 310 队基准与监控 7 项。
4. **交互沙盘**：6 个预设、6 种情景、价格/广告/关怀/质量/产能分配/厂房机器投资/运营改进/长贷变化等旋钮实时联动；输出净利、现金、短贷、ROE、成本结构、现金瀑布、价格敏感曲线、广告边际回报、情景对比和风险灯。
5. **模型来源**：8 张公式卡、参数与弹性假设、六情景定义、利率压力表、ref_share 敏感性、10 条已知局限、23 份来源（含 SHA-256 与相对路径）、5 条口径词典。

## 运行与验证

数据同步（使用项目固定 venv，内含 `xlrd`；只读 `cesim_jianfeng_shidai`，不写回）：

```bash
cd mba_site
PY="${CESIM_ROOT:-$HOME/riven/workspace/cesim_jianfeng_shidai}/工具/cesim-cheat/cesimAnalyze/.venv/bin/python"
"$PY" \
  decision_board/scripts/sync_data.py
```

（`CESIM_ROOT` 默认 `~/riven/workspace/cesim_jianfeng_shidai`，可用环境变量覆盖。）

构建与两层校验：

```bash
python3 decision_board/build.py
python3 decision_board/scripts/verify.py
NODE_PATH="$PWD/tests/node_modules" \
  node decision_board/scripts/e2e_check.cjs
```

本地预览（任意静态服务器；页面资源用绝对路径 `/decision_board/...`，不要直接双击）：

```bash
cd mba_site
python3 -m http.server 8765 --bind 127.0.0.1
# 打开 http://127.0.0.1:8765/decision_board/index.html
```

`e2e_check.cjs` 会自行挑空闲端口、用本机 Chrome 无头跑桌面/移动检查，并把 `e2e_report.json` 写回 `screenshots/`。

## 数据来源与口径

同步脚本按 `AGENT.md → CURRENT.md → MANIFEST.md → 指定文件` 顺序只读白名单文件，不扫描 `archive/`。页面只展示相对 `cesim_jianfeng_shidai` 的路径，不出现本机绝对路径、凭据或个人信息。共 23 份来源（完整哈希见 `data/site_data.json` 的 `sources` 数组及页面「模型来源」表）：

**A 类 · 实结 / 官方**
- `results-ir00.xls` / `results-pr01.xls`：初始与练习回合（不计分）
- `results-r01.xls` / `results-r02.xls`：正式 R1/R2 结算（10 队 × 105/110 指标）
- `12-23_2319_R3市场前景_全文与参数.md`：R3 官方前景原文与公开参数
- `12-23_2325_R3决策字段与基线.json`：R3 43 行字段、基线、控件
- `12-23_2317_正式R2_核心横截面.json`：R2 10 队横截面（与 xls 交叉核对）
- `12-24_2350_查证_跨市场31市场_R2_队级汇总.json`：31 市场 × 10 队 R1/R2 汇总
- `2026-12-24 原始记录_平台操作员_2358_跨市场可见性与R3前景等只读查证.md`：平台实见读回记录

**冻结决策表（送审版本，不等于线上实结）**
- `roundF01_决策表_v0.7.md`（R1，17 项）
- `roundF02_决策表_v1.0.md`（R2，27 项）
- `roundF03_决策表_v1.0.md` / `v1.1.md` / `v1.2.md`（R3，各 43 行）

**校准模型与模型输出（情景测算）**
- `r3_calibrated_model.py`：R3 校准近似模型源
- `r3_v12_model_output_20261224.txt`：v1.2 六情景、现金桥、敏感性、利率惩罚
- `r3_external_review_check_output_20261224.txt`：外部核验
- `r3_strategy_audit_output_20261224.txt`：定价/产能审计
- `r4_r7_route_plan_output_20261224.txt`：R4–R7 三路线与供给冲击

**台账与审核**
- `假设与复盘台账.md`、`竞对与行情跟踪.md`
- 红队对 R3 v1.1、v1.2 的两份独立复核裁决（均为 CONDITIONAL PASS）

**关键实结基线（页面与校验一致）**
- R1：收入 10,532.44 / 净利 1,262.60 / 累计 1,878.89 / 现金 1,916.87 / 利率 5.59%
- R2：收入 13,667.72 / 净利 1,592.13 / 累计 3,471.01 / 现金 1,720.15 / 长贷 12,240 / 利率 4.0645% / ROE 34.0566% / ROCE 16.0908% / EBIT 率 19.9137%
- R2 十队：陇途卓航 3,680.44 / 熊熊上分 3,590.12 / 末刻奇兵 3,471.01 / GoGoGo 2,924.12 …
- R3 官方 Results 尚未结算；v1.2 基准净利 4,594.15 / 现金 2,478.86 / 短贷 0 / 利率 4.64% / 权益比 34.17% 是**模型情景**，不是实结。

## R3 状态与口径冲突（页面已如实标注）

数据截止 2026-12-25 00:05：
- 平台团队列实见 **v1.1**（P80 + 长贷 5,300；平台派生净利 **4,645**；冻结表模型基准取整 4,644）
- 队长个人列实见 **v1.2**（P80 + 长贷 6,800；平台派生净利 **4,596**；冻结表模型基准取整 4,594），红队为 **CONDITIONAL PASS**，等待委托人书面确认与「保存为小组决策」
- `CURRENT.md` 仍记录 v1.0（口径冲突，页面已标注待核实）
- R3 官方 Results 未出；页面不把 v1.1/v1.2 写成实结

## 沙盘模型（校准近似模型）

- **份额**：`odds = odds_anchor × (P/P0)^βp × (Ad/Ad0)^βa × (Care/Care0)^βc × (Q/Q0)^βq / competition`，`share = odds/(1+odds)`。芬兰锚点取自 R2 实际 odds；美国无 A 类锚点，`ref_share = 10%` 为显式假设（另有 5%–15% 敏感性表）。
- **效率**：`target = 0.78 × op^0.226`，`eff_P = eff_P_R2 + 0.55 × (target − eff_P_R2)`，`eff_R = eff_P × 0.7878`。
- **产能**：`capacity = min(plant_cap × 0.95, mach_cap × 0.75 + mach_inv)`；厂房当年折 5%，机器当年折 25%。
- **成本**：原料 P 86.8 / R 58.3；运输芬兰 1.2 / 美国 5.3；工资基数 42 × 三班系数 1.7367 / 效率；期末库存按原料+工资估值；管理 600、研发 200、仓储 6.1/单位。
- **现金与融资**：应计 AR/AP 各 30 天；`cash_pre = 期初现金 + 净利 + 折旧 − ΔAR − 期末库存 + ΔAP − CapEx + Δ长贷 + 预付款`；低于最低现金 300 时自动短贷补足；短贷利率 = 基准利率 + 4pp 溢价。
- **利率**：`rate = clamp(17.0236 × exp(−4.515 × equity_ratio) + 1.0, 2.0, 15.0)`，短贷与长贷利息按期中余额计提。
- **税与回报**：税前利润 = EBIT + 利息收入 − 长贷利息 − 短贷利息；税率 29%；ROE 用期初期末平均权益，ROCE 用平均权益+长贷。
- **收敛**：短贷—利率—净利固定点迭代（阻尼 0.5，上限 300 次，收敛阈值 1e-10）。
- **六情景**：`base_fi700`（基准 700/707）、`page900`（页面上限 900/990）、`headwind`（芬兰走弱 + 美国竞争加剧）、`severe`（美国 350/353 + 份额受挫）、`us_fail`（美国失效、仅芬兰）、`race`（美欧价格战）。各情景参数见页面「模型来源」的情景定义表。
- **六预设**：v1.2 送审候选 / 保守 P60 / 激进 P130 / 价格战 / 美国失效 / 逆风。

**已知局限（页面「模型来源」有 10 条同文说明）**
- 美国参考份额 10% 无 A 类锚点，5% 时净利降至约 2,954.73（仍零短贷）
- 美国总需求 700/707 是情景假设，不是官方预测；900/990 仅为页面上限
- 芬兰新竞品仅有定性描述，竞争乘数 1.15 为假设
- 美国需求弹性 P −3.0 / R −2.5 与广告/关怀/质量为显式假设
- 广告、质量、关怀不含跨回合滞后记忆；对手反应不进需求函数
- 对手预测是历史原型 + 权重判断，不是博弈均衡
- 35k R 大客户订单只计 10% 预付款，不建模 R4 交付挤占与违约
- 利率曲线由 6 个清洁样本拟合，高杠杆段外推误差放大
- R3 43 行无外包/美国本地生产字段，沙盘不设相关旋钮
- **R&D 与运营提效区分**：平台研发费固定 200 计入营销；控件 `op` 是运营改进，只通过效率公式影响产出，不是研发弹性

## 部署方案

根仓库接入：
- `nginx.conf`：新增 `location = /decision_board` 与 `location = /decision_board/`，回源到 `/decision_board/index.html`，`Cache-Control: no-cache`
- `deploy.sh`：在 `web/decision_board/` 复制 `index.html`、`assets/`、`favicon.svg`
- `reports/index.html`：报告二级菜单新增「尖烽决策透明化看板」入口

上线步骤（由总协调/平台执行）：
1. 提交本次路径（勿 `git add -A`，工作区有其他线程未跟踪文件）并推 `origin` + `server`
2. `ssh <server-host>` 到站点仓库执行 `bash deploy.sh`
3. 验证 `curl -I https://mba.rivenmu.cn:20001/decision_board` 与 `/reports`，确认 200、无控制台报错、说明页数字与 `site_data.json` 一致
4. 回滚：恢复上一版 `web/decision_board/index.html` 或移除 `nginx.conf` 两行路由后重载 web 容器；不影响现有页面/API

## 已知风险 / 待办
- 后续如 R3 已结算或委托人确认保存新版本，需先重跑 `sync_data.py`、`build.py`、`verify.py` 刷新快照（当前快照为 00:05）
- `CURRENT.md` 的 v1.0 与平台实见 v1.1/v1.2 冲突，已如实标注，等待团队核实
- 页面为公开静态页，只含已脱敏决策数据与公开学习区内容；不含凭据
