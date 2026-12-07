# MBA 学习区设计系统（v0.10.3）

五页（首页 `/`、课表 `/schedule`、同窗 `/countdown`、会计 `/accounting_study`、报告 `/reports`）共用一套 token 与同一套顶栏。改视觉先改这里，再同步各页；`scripts/check_tokens.py` 校验核心 token 一致。

## 1. 颜色

| token | 值 | 用途 |
|---|---|---|
| `--bg` | `#F7F8FA` | 页面底色 |
| `--surface` | `#FFFFFF` | 卡片 |
| `--surface2` | `#F3F4F7` | 次级底 |
| `--text` / `--text2` / `--text3` | `#1F2329` / `#5A616D` / `#666D78` | 主/次/提示文字 |
| `--primary` / `--primary-h` / `--primary-c` | `#1A5FD0` / `#164FB0` / `#E8F0FE` | 主色、hover、浅底 |
| `--border` / `--border2` | `#EDEFF3` / `#DDE1E8` | 边框 |
| `--success` / `--warning` / `--error` | `#0B7C7C` / `#B45309` / `#C42C74` | 状态与课程类别 |
| `--accent` | `#FFB020` | 手册卡、存本地 |

课表保留旧变量名作为别名（`--paper/--ink/--indigo/...`），避免重写大量规则；值必须映射到上表。

## 2. 字体

- `Inter` 400/500/600/700/800（latin）
- `Instrument Serif` 400（标题）
- `JetBrains Mono` 400/500/700（数字/代码）
- 中文回落：`PingFang SC` / `Songti SC` / `Microsoft YaHei`。

来源：`assets/fonts/*.woff2`（@fontsource v5.3.0，OFL）。hub/study 引用 `/assets/fonts.css`；课表单文件用 `scripts/embed_fonts.py` 内联 base64，离线仍可用。

## 3. 统一通栏与页脚

**唯一来源**：`partials/site_shell.{html,css,js}`。`scripts/sync_site_shell.py` 把渲染后的 `<style>` / `<header>` / `<script>` 注入五个页面的 `SHELL_STYLE/HEADER/SCRIPT` 标记区间；页面里标记区间内不要手改，改完跑一次同步、`--check` 校验漂移。

- 结构：左「logo + MBA 学习区 + 版本徽章 + 页面名」，中右「导航（首页/课表/同窗/会计/报告）」，右侧「在线人数 + 账号胶囊」。
- 高度 60px（≤720px 54px），sticky，白底 86% + 14px 模糊，底部 1px `--border`；颜色写死为 token 值，不依赖各页变量名（课表页用别名）。
- 窄屏：隐藏品牌文字/页面名/在线人数，导航 2 字标签；≤360px 再隐藏版本徽章。
- 页面差异只有三处：页面名、当前导航高亮、`data-shell="class"`（课表/同窗，启用「首次选班」与 `mba-class`）。
- 账号胶囊：`#loginBtn`（登录/登出）+ `#userChip`（头像 + 名字）。登录交互由页面接管：课表页监听 `mba:login` 做原地 PKCE，其余页默认跳 `/schedule?login=1&from=<当前页>`；登出同理（`mba:logout`）。
- 课表页的第二行 `.tool-row`（班级 / 学期 / 导出 / 存本地 / 重置）sticky 在通栏下方（`top:60px`，移动端 54px）。
- 页脚各页保留：`RIVEN · MBA 学习区 · <页面> vX.Y.Z · 统一入口`。

## 4. 圆角与阴影

`--r-xs/sm/md/lg/xl = 6/8/12/18/24px`；卡片用 `lg`，按钮/输入用 `md/full`。
阴影三档（`--sh1/2/3`）取会计页：`0 4px 14px rgba(13,32,84,.04)` 起，hover 升到 `0 18px 44px rgba(13,32,84,.14)`。

## 5. 图标

`assets/logo.svg`：蓝底圆角方块 + 白色 M + 黄底线；同时作 `favicon.svg`。三页 `<link rel="icon" href="/favicon.svg">`。

## 6. 校验

```bash
python3 scripts/sync_site_shell.py --check   # 通栏片段与页面已同步
python3 scripts/check_tokens.py              # 各页核心 token 一致
python3 scripts/embed_fonts.py --check       # 课表字体内联不是旧版
```

## 7. 版面与文案

- 不放标语、引导语、功能说明段、重复字段名与次要标签；一屏一件事，标题即结论，用位置、分组、字号、留白表达从属关系。
- 一页非得靠说明文字才看得懂，说明布局没做对——**改布局，不补文字**。
- 必须解释的口径与异常用 `<i>` 做行内小注（斜体小字或悬停 `title`），不另起段落、不加横幅；表单校验错误、空状态、危险操作确认属于必要信息，保留。
- 每个改动同时提升 UX、DX、AX，且不弄坏已有页面。总则见 [`../../../platform/AGENTS.md`](../../../platform/AGENTS.md)「工程与产出规范」。
