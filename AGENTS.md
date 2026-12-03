# AGENTS — 默认读取

> opencode / codex / Muse 等 agent 启动时默认读取本文件。

## 项目
26级MBA 学习站 —— 单文件课表 `MBA-Schedule.html`（七班合一、双学期、非集班三学期、日历+选课+冲突+进度+打印）+ 同窗进度 `countdown/`（`/countdown`）+ 会计练习页 `study/`（`/accounting_study`）+ 报告二级菜单 `reports/`（`/reports`，辩证法 PPT 等入口，`/dialectics` 路由不变）+ 开卷手册 + 选课云方案/偏好 API。线上 `https://mba.rivenmu.cn:20001` 是学习区首页，课表在 `/schedule`。

**统一通栏**：`partials/site_shell.{html,css,js}` 是唯一来源，`scripts/sync_site_shell.py` 注入五个页面的 `SHELL_*` 标记区间（产物仍是单文件）。改通栏只改 partials，不要直接改页面里标记区间的内容；账号胶囊 `#loginBtn/#userChip` 与在线人数也由 shell 统一渲染。

## 当前版本
`v0.10.2` — 展示于 `MBA-Schedule.html` 标题徽章与页脚，代码内 `const VERSION = "v0.10.2"`，`README` 标题区同步。

## 发版规则（强制）
- 每次更新自动升 **小版本**：`v0.10.1` → `v0.10.2` … 以此类推，无需询问。
- 较重大的 bug 修复或功能更新：可升 **次版本**：`v0.8.x` → `v0.9.0`。
- **禁止**自行升至 `1.0.0`，需用户明确通知后方可升级。
- 版本号需同步更新三处：`MBA-Schedule.html` 内 `VERSION` 常量与标题/页脚徽标、`README`、`AGENTS.md`/`CLAUDE.md` 本段。
- **提交前必查版本（禁重复号）**：凡带内容变更的提交，先 `git log --oneline -1` 确认上一版本号，
  本次必须递增一档后再提交，禁止与上一版本同号（曾出现并行提交同标 `v0.8.0` 的事故）。
  测试中徽章断言用精确匹配（`toBe('vX.Y.Z')`），号没同步测试即红。

## 命名规范（全仓通用 · 硬性）

**默认规则**：新建的目录名、以及 AI 新建的文件名，一律**全小写英文 + 下划线连词**（`mba_class`、`schedule_analysis`、`build_deck.py`）。禁止中文、大写字母、空格、连字符。

**只有这两类受本规则约束**：

1. 目录名
2. AI 新建的产物与脚本：`.html` / `.css` / `.py` / `.sh` / 自建 `.json` / 图片 / pptx、pdf、csv 等导出文件

**例外清单（命中即保持原名，禁止为「统一风格」改名）**：

| # | 例外 | 例子 |
|---|---|---|
| 1 | `.md` 文档 | `AGENTS.md`、`README.md`、`docs/deploy.md` |
| 2 | 生态约定俗称的固定文件名 | `Dockerfile`、`Dockerfile.dev`、`Makefile`、`CMakeLists.txt`、`LICENSE`、`Procfile`、`Gemfile`、`Cargo.toml`、`package.json`、`package-lock.json`、`tsconfig*.json`、`requirements.txt`、`docker-compose.yml`、`nginx.conf`、`pytest.ini` |
| 3 | 点文件与工具配置 | `.gitignore`、`.gitattributes`、`.editorconfig`、`.env*`、`.eslintrc*`、`.prettierrc*`、`.npmrc`、`.DS_Store` |
| 4 | 代码源文件：跟随语言 / 框架约定，且必须与引用路径一致 | React 组件 PascalCase（`EChart.tsx`）、camelCase 工具（`chartTheme.ts`）、Vue 单文件（`App.vue`）、既有交付物（`MBA-Schedule.html`）。**已存在的代码文件永不因本规则改名** |
| 5 | 用户提供 / 第三方产出 | 原始数据、下载包、解压目录、厂商模板、软件安装目录 |
| 6 | 既有历史文件与目录 | 只约束新建；发现不合规**先报告，不擅自批量改名** |
| 7 | 外部硬性要求 | 平台 / 工具强制的大小写、系统保留名 |

**判定顺序**：先比对例外表 1–7，命中则保持原名；全部未命中才套默认规则。若某名字命中例外、但明显是 AI 自己造的临时文件（`新建文件夹`、`未命名-2`、`111`），仍按默认规则重命名。

> 本节与 `../../platform/AGENTS.md` 同名小节保持一致，冲突时以 platform 为准。

## 学习页与 API
- `/accounting_study`：MBA 会计三表练习，单文件 `study/index.html`，公开可看，进度默认只存浏览器；旧 `/study/` 301 过来。
- 云同步：课表与学习页共用 `localStorage` 的 `mba-id-token` / `mba-refresh-token`（新标签页、关浏览器都保持登录）；续期用公开的 `/api/auth/config` 取 issuer/clientId，再调 Logto `/token`，401 时先续期重试一次；不自己做 OIDC 跳转。
- 登录会话：课表页 scope 含 `offline_access`，回调校验 `state`；打开页面若无令牌但本机登录过，`prompt=none` 静默登回；登出结束 Logto 会话，避免被静默登回。Logto 应用须开 `alwaysIssueRefreshToken`。
- API（`api/`，Express）：先验 Logto ID Token，再校验 `organizations` 含 UCAS（`LOGTO_ORG_ID`），否则 403；`schemes`、`prefs`、`study` 都走同一道校验。`/api/prefs` 存登录后的跨设备偏好（目前只有 `{classId}`，4KB 上限、整份覆盖）。JWKS 用 Logto 的 `<issuer>/jwks`（`jwks_uri`），不要拼 `/.well-known/jwks.json`（Logto 是 404，会导致所有带 token 的接口 401）。
- 数据库：`mba` 库，`db/001-schemes.sql`、`db/002-study.sql`、`db/003-prefs.sql`，复用 `iqair_db` 实例。**加表要手动执行对应 sql**（生产与 dev 各跑一次）。
- 手册：源文件在 `../会计期末考试资料/开卷考试极速快查手册.html`，用 `scripts/publish_handbook.sh` 原子发布。

## 开发环境（ubuntu-dev · 2026-11-23）
- 开发/测试在 **`10.0.0.4`**（`ubuntu-dev`），生产仍在 `10.0.0.2`；两边同代码、独立容器与库。
  - 课表：`http://10.0.0.4:7899/MBA-Schedule.html`；学习区首页 `http://10.0.0.4:7899/`；接口健康 `http://10.0.0.4:7899/api/health`。
  - 容器：`dev-mba-web`（nginx，对外 7899）、`dev-mba-api`（Express，内网 3000，不发布端口）。
  - 库：`dev-iqair-db` 实例的 `mba` 库，用户 `mba_user`（与生产同一个库名，不同实例）。dev 库是**空结构、没有业务数据**；表来自 `db/001-schemes.sql` + `db/002-study.sql`（已于 2026-11-23 应用），**以后加表要手动重跑这两个文件**，没有自动迁移。
- **远端操作**：`ssh rivenmu@10.0.0.4`；四个协作账号没有 root（只能 `sudo devctl`），重建 dev 栈由 rivenmu 执行。
- **源码位置**：`/srv/local/dev/src/mba_class/mba_site`（Mac 推送，每 3 秒；同目录下 `web/` 是渲染产物，不是源码）。
- **静态页要手动渲染**：源码里的占位符不能直接对外，改完源码必须跑一次
  `bash /srv/local/dev/mba/render.sh`（把 `LOGTO_ISSUER`、`CLIENT_ID` 注入到 `/srv/local/dev/mba/web`）。
  生产对应的是 `deploy.sh`，**dev 不要跑 `deploy.sh`**（它会 `git pull` 并改写服务器 `.env`）。
- **dev 的 nginx 配置是单独的**：`/srv/local/dev/mba/nginx.conf`，用 `resolver 127.0.0.11` + 变量 `proxy_pass`，这样 api 容器重建换 IP 后不会 502。生产的 `nginx.conf` 仍是静态解析，两者不要互相覆盖。
- **Logto**：应用 `k6js5d0fjavi80ivthb8y`，`redirectUri = 当前 origin + "/MBA-Schedule.html"`（不是 `/callback`）。dev 已登记 `http://10.0.0.4:7899/MBA-Schedule.html` 与 `/`，登出回调也已补。
- **局域网 http 不是安全上下文**：`crypto.subtle` 为 `undefined`，页面内置纯 JS `sha256js()` 兜底算 PKCE；改登录逻辑时不要退回到只用 `crypto.subtle`，否则用 `http://10.0.0.4:7899` 打开会弹「登录需要 https 访问」。
- 同步状态看 `http://10.0.0.4:8083/` 页脚「最后同步」；红了先查 Mac 上 `~/bin/dev-push-loop.sh`。
- 跨系统拓扑以 [`../../platform/docs/开发环境_ubuntu-dev.md`](../../platform/docs/开发环境_ubuntu-dev.md) 为权威。

## 部署
- 站点结构：`/` 学习区首页（`home/index.html`）→ `/schedule` 课表、`/accounting_study` 会计练习、`/countdown` 同窗进度、`/reports` 报告（`/dialectics` 是报告条目，路由不动）；旧 `/study/` 301。各页共用冷白+亮蓝 token、自托管字体、logo 与同一套顶栏（`partials/site_shell.*`），规范见 `docs/design-system.md`。
- 卡槽：游客本机（localStorage，最多 3 个），登录后云卡槽（`schemes`，最多 3 个）；所有用户先选卡槽，自动保存；登录后选云卡槽并自动云同步。
- 在线：`/api/study/online` 合并课表+会计页，15 分钟窗口；通栏统一显示「学习区 N 人在线」（shell 取数）。
- 登录：只有课表页做完整 PKCE；其他页的账号胶囊登录=跳 `/schedule?login=1&from=<当前页>` 再回来（Logto 只登记了 `/MBA-Schedule.html` 回调）。
- 全部走 `docker-compose.yml`（web nginx `7899` + mba-api 内网），Mac 推 `origin`（GitHub）与 `server`（服务器裸仓），服务器 `bash deploy.sh` 注入 Logto 真值并重建。
- 真值在服务器 `~/.mba-deploy.env`（600，不进 git）；Lucky 把 `mba.rivenmu.cn` 指向 `10.0.0.2:7899`。
- 回滚：Lucky 指回 `7900` 静态站（文件保留一周）。

## 约定
- 单文件交付，直接双击可用；测试 `cd tests && npx playwright test` 保持 `145` 项通过，API 单测 `cd api && npm test`。
- 通栏/页面一致性：`python3 scripts/sync_site_shell.py --check`；token 一致：`python3 scripts/check_tokens.py`；字体：`python3 scripts/embed_fonts.py --check`；同窗数据：`node scripts/sync_countdown_data.mjs --check`。
- 原始 PDF 已加入 `.gitignore`，不提交。
- **不过度防御性编程**：只处理真会发生的失败（浏览器能力缺失、登录态过期、接口 401/403、存储写满）；不为「理论上可能」加兜底分支、静默重试、只调用一次的封装与预留参数。说不出「谁在什么情况下会触发」就不写；错误要暴露。
- **复核要做，测试不凑数**：现有测试保持全绿（见上条）；新测试只加在改错会静默出错的地方（登录态续期、卡槽同步、冲突与打印分页），不给纯展示标记补断言。改完自己真打开三页看。
- **网页砍掉解释性装饰**：不放标语、引导语、功能说明段、重复字段名与次要标签；靠布局、层级、留白让人看懂，不靠补文字。每个决定同时提升 UX、DX、AX 且不弄坏已有页面；必须解释的口径用 `<i>` 做行内小注，不另起段落。视觉细则见 [docs/design-system.md](docs/design-system.md)，总则见 [`../../platform/AGENTS.md`](../../platform/AGENTS.md)「工程与产出规范」。
- **提交即留痕**：每次 commit 正文写清「做了什么 / 关键决策 / 验证结果 / 是否上线」，禁止单行提交；开工先 `git log -n 8 --stat` 看最近变更。本项目不设迭代记录文档；不落地代码的排查结论记 `mnemon` 或 [docs/deploy.md](docs/deploy.md)。总则见 [`../../platform/AGENTS.md`](../../platform/AGENTS.md)「工程与产出规范」第 5 条。
