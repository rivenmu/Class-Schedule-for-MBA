# 📅 MBA 课程预选表 · 可视化日历 `v0.11.30`

> 个人业余整理 · 仅供直观了解选课冲突与学分测算参考 · 见页内免责声明

## ⬇️ 直接下载试用

点击下方链接下载 HTML 到本地，浏览器双击即可打开使用（单文件、无需安装、可离线运行）：

- **七班合一 · 2026 秋季 / 2027 春夏 / 非集班 2027 秋**（含全集班 / 综合班 / 非全日制集中班 / 人工智能与应用班 / 数字化转型与数字化创业班 / 脱产班 / 金融班 一键切换）：[MBA-Schedule.html](https://raw.githubusercontent.com/rivenmu/Class-Schedule-for-MBA/master/MBA-Schedule.html) `v0.11.30`

> 💡 如果浏览器直接显示源码，请右键 →「另存为」下载后再打开。

## 在线入口

- 学习区首页：`https://mba.rivenmu.cn:20001/`
- 课表与选课：`https://mba.rivenmu.cn:20001/schedule`
- 会计练习：`https://mba.rivenmu.cn:20001/accounting_study`
- 开卷手册：`https://mba.rivenmu.cn:20001/accounting_study/handbook/`
- 同窗进度：`https://mba.rivenmu.cn:20001/countdown`
- 报告（二级菜单）：`https://mba.rivenmu.cn:20001/reports`（辩证法 PPT `/dialectics`、数据模型与决策 PPT `/decision_report`）
- 尖烽决策透明化看板：`https://mba.rivenmu.cn:20001/decision_board`（决策链路与版本库、竞对情报、R3 交互沙盘与模型公式）

## 功能简介

- 🧭 **同一套通栏**：首页 / 课表 / 同窗 / 会计 / 报告共用 `partials/site_shell.*`（品牌 + 导航 + 在线人数 + 账号），改一处五页同步
- 👋 **首次进入先选班**：选一次记在本机，课表与同窗进度共用同一个「我的班」；登录后还可跨设备记忆
- 📅 多学期可视化日历（2026 秋季 · 2027 春夏预测 · 非集班 2027 秋季第三学期）
- 🔀 **七班切换**：表中间顶部位置选择班级，顶部下拉切换 全集班 / 综合班 / 非全日制集中班 / 人工智能与应用班 / 数字化转型与数字化创业班 / 脱产班 / 金融班，晚间选修课共享，白天课程按各班实际课表展示
- 🧭 **使用指引**：中间选班级，右上切学期，左侧选课——表中间顶部选班级，左侧课程勾选区按类型筛选勾选，右上角一键切换 2026 秋季 / 2027 春夏（预测）；非集班多一个 2027 秋季（第三学期，据 25 级课表 +364 天推算）
- ✅ 课程勾选 + 5 类筛选（核心/必修/选修/暑期选修/专业，必修已合并原必选）+ 冲突组分组（A-F / G-J；脱产/金融等周六下午 K 组）
- 📊 选课进度展示区：本学期选课比例、各学期学分汇总（非集班三学期）
- 🔐 登录：课表页原地 PKCE；同窗/会计/首页的账号胶囊跳课表登录再回原页；登录后可把「所在班级」存到云端（`/api/prefs`）
- 💾 一键「保存选课下载 html」固化为本地文件，随时回看
- 📄 导出 PDF 便于打印共享

## 📱 移动端完美适配

本项目已全面适配手机浏览器，在 iPhone SE（320px）至 iPad（768px）及桌面端均可完美使用全部功能：

- **日历**：≤720px 保留 7 列网格、横向滑动查看整月（日期列 + 课程卡片），告别 7 列网格压扁
- **选课**：底部抽屉式面板，触控目标 ≥38px，筛选 / 勾选 / 冲突组全可用
- **已选课程列表**：≤720px 自动切换为卡片式布局，课程信息一目了然
- **弹窗**：手机端全屏底部弹出，支持安全区域（刘海 / 底部横条）
- **保存**：iOS Safari 下自动提示用分享菜单「存储到文件」；Android / 桌面直接下载
- **导出 PDF**：window.print 在移动浏览器上唤起系统打印对话框

### 测试

```bash
cd tests && npm install && npx playwright install chromium && npx playwright test
```

102 项端到端测试（3 视口 × 24）覆盖 320 / 375 / 390px 三种手机视口，验证无横向溢出、无 console 错误、触控目标 ≥36px、选课 / 切学期 / 弹窗 / 冲突组 / 保存 / 导出 全流程。


## 项目结构
```
Class-Schedule-for-MBA/
├── README.md                       # 本文件
├── .gitignore                      # 已忽略所有 *.pdf 原表及 .playwright-mcp/
├── MBA-Schedule.html               # 七班合一主版本 v0.11.30 冷白视觉（单文件，直接双击可用）
├── assets/                         # 自托管字体、logo、favicon 源
├── home/index.html                 # 学习区首页（课表 + 会计 + 辩证法 + 同窗进度）
├── countdown/index.html            # 同窗进度（课业进度、见面次数、重逢与毕业倒计时）
├── reports/index.html              # 报告二级菜单（辩证法 PPT、数据模型与决策 PPT 等入口）
├── decision_report/                # 数据模型与决策交互课件（/decision_report + A4 手卡 + 纯标准库管线）
├── decision_board/                 # 尖烽决策透明化看板（/decision_board，数据抽取 + 单文件构建 + 预检）
├── partials/                       # 统一通栏唯一来源（site_shell.html/css/js）
├── scripts/sync_site_shell.py      # 把通栏渲染进五个页面的 SHELL_* 区间（--check 校验漂移）
├── study/index.html                # 会计三表练习（部署为 /accounting_study）
├── handbook/                       # 开卷手册发布落点（git 忽略正文）
├── scripts/publish_handbook.sh     # 手册原子发布
├── api/                            # Express API：云方案 + 偏好 + 学习进度 + 在线人数
├── db/                             # 001-schemes.sql / 002-study.sql / 003-prefs.sql
├── tests/                          # 端到端测试（Playwright）
│   ├── mobile.spec.mjs
│   ├── playwright.config.mjs
│   └── scripts/lib.mjs
└── 原始课表 PDFs（本地自备，已加入 .gitignore，不提交）
    ├── 国科大26级MBA_全集班/source/*.pdf
    ├── 国科大26 级MBA _综合班/source/*.pdf
    ├── 国科大26 级MBA _非集班/source/*.pdf
    ├── 国科大26级MBA_人工智能班/source/*.pdf
    ├── 国科大26级MBA_数字化班/source/*.pdf
    ├── 国科大26级MBA_脱产班/source/*.pdf
    └── 国科大26级MBA_金融班/source/*.pdf
```

## 扩展其他班级
- 七班共享同一 HTML 文件，通过顶部班级下拉切换器加载不同数据。新增班级只需：
  1. 在 `MBA-Schedule.html` 的 `CLASSES` 对象中追加新班级数据
  2. 在 header 的 `#classSelect` 下拉中追加 `<option>`
- 班级文件夹命名规范：`{学校}{年级}MBA_{班级}`
- 历史版本：`archive-v*.html`

## 免责声明
本课表为个人业余时间整理，仅供直观了解选课冲突与学分测算参考，不代表学校官方发布。手工整理难免存在疏漏、更新延迟或显示误差。2027 秋季学期课程为基于公开信息的预测编排，最终安排请以经管学院/MBA 中心等官方课表为准。选课前请务必二次核对。
