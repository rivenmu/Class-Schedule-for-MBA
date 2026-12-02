# MBA 学习区设计系统（v0.9.1）

三页（学习区首页 `/`、课表 `/schedule`、会计练习 `/accounting_study`）共用一套 token。改视觉先改这里，再同步三页；`scripts/check_tokens.py` 会校验核心 token 一致。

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

## 3. 顶栏与页脚

- 顶栏 64px，sticky，白底 82% + 12–14px 模糊，底部 1px `--border`。
- 左侧：28px 品牌标（`assets/logo.svg`）+「MBA 学习区」+ 页面名。
- 右侧：胶囊导航（当前页 `--primary-c`）。
- 课表桌面第二行放班级/学期/导出；移动端 ≤480px 收紧：品牌单行省略、在线徽标绝对定位右上、操作按钮两列。
- 页脚三页都有：`RIVEN · MBA 学习区 · <页面> vX.Y.Z · 统一入口`。

## 4. 圆角与阴影

`--r-xs/sm/md/lg/xl = 6/8/12/18/24px`；卡片用 `lg`，按钮/输入用 `md/full`。
阴影三档（`--sh1/2/3`）取会计页：`0 4px 14px rgba(13,32,84,.04)` 起，hover 升到 `0 18px 44px rgba(13,32,84,.14)`。

## 5. 图标

`assets/logo.svg`：蓝底圆角方块 + 白色 M + 黄底线；同时作 `favicon.svg`。三页 `<link rel="icon" href="/favicon.svg">`。

## 6. 校验

```bash
python3 scripts/check_tokens.py      # 三页核心 token 一致
python3 scripts/embed_fonts.py --check  # 课表字体内联不是旧版
```

## 7. 版面与文案

- 不放标语、引导语、功能说明段、重复字段名与次要标签；一屏一件事，标题即结论，用位置、分组、字号、留白表达从属关系。
- 一页非得靠说明文字才看得懂，说明布局没做对——**改布局，不补文字**。
- 必须解释的口径与异常用 `<i>` 做行内小注（斜体小字或悬停 `title`），不另起段落、不加横幅；表单校验错误、空状态、危险操作确认属于必要信息，保留。
- 每个改动同时提升 UX、DX、AX，且不弄坏已有页面。总则见 [`../../../platform/AGENTS.md`](../../../platform/AGENTS.md)「工程与产出规范」。
