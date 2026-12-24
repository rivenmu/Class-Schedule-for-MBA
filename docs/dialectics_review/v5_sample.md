# v5 样板记录 · 01 封面 + 13 人机融合

2026-12-24　｜　按已拍板的推荐方案做的两页样板，未动原版 `dialectics/index.html`，未上线

> **2026-12-25**：全量 14 页已完成并上线独立 `/dialectics_v5`；本文只保留 01 / 13 两页样板阶段的记录与视频规格。全量发布、验收与已知边界见 [v5_release.md](./v5_release.md)。

> 状态（10:06）：样板方向已确认。全量 14 页重构与独立上线已排期 **2026-12-24 23:00**；旧 `/dialectics` 保持不动，新版本走独立 `dialectics_v5/` 与 `/dialectics_v5`。
>
> 10:18 用户补充：**黑白都留着一部分**。全量重构采用黑白相间：浅色 5 页（02 / 04 / 07 / 10 / 12，纸白/象牙），深色 9 页（01 / 03 / 05 / 06 / 08 / 09 / 11 / 13 / 14，玄黑光学）；本样板两页都是深色，不需要改动。

- 打开：[dialectics/v5.html](../../dialectics/v5.html)（单文件约 5.57 MB；字体、两张 Blender still、6 秒循环视频都内嵌，可离线双击）
- 状态大图：[v5_sample_contact_sheet.png](./v5_sample_contact_sheet.png)　·　环绕八角度：[v5_loop_orbit_sheet.png](./v5_loop_orbit_sheet.png)　·　融合后大图：[v5_fused_page.png](./v5_fused_page.png)
- 模板：[v5_template.html](../../dialectics/v5_template.html)　·　构建：[build_v5.py](../../dialectics/build_v5.py)　·　编码：[encode_v5_loop.sh](../../dialectics/encode_v5_loop.sh)
- Blender：`v5_assets/cover_scene.py`（封面）/ `v5_assets/mobius_loop_scene.py`（循环）/ `v5_assets/mobius_scene.py`（透明 poster）
- 视频：`v5_assets/mobius_loop.mp4`（2.15 MB）/ `mobius_loop.webm`（1.66 MB）；poster `v5_assets/mobius_still.webp`（59 KB）

## 这两页是什么

- **01 封面**：玄黑底 122px 大标题（白 + 钛金渐变）；Blender 奇点星图 still；取消重复文字按钮，奇点本体 → iris 进入 13。
- **13 人机融合**：初始冷/暖对半，光刃可拖（8–92%）；低于 38% 出「排斥工具」、高于 62% 出「盲从算法」，归中（42–58%）后融合按钮可用。融合为 `is-fused` 后，融合层渐显四条结论，视频/静帧从中心渐显。
- 融合后的视觉物是 **一条均匀半扭转的莫比乌斯带**。不要把它看成两个面：沿中线走一圈会翻到「另一面」，所以唯一一个面、唯一一条金边。
- 释义行保留在环下：「莫比乌斯环｜只有一个面、一条边：沿带子走一圈，冰蓝的一面会翻成钛金的一面。」

## 本轮修订（2026-12-24 · 视频 + 更自然柔和的扭转）

1. **扭转从局部堆叠改为全周均摊**：`phi = u/2`，角速度恒定 `0.5`；之前把 180° 集中在局部一段（后来试验过 2.6 rad 仍见前侧凸出），现在整圈无鼓包、无收腰的折角，像一条缓慢拧转的丝带。
2. **真正的 6 秒无缝环绕视频**：180 帧、30 fps、360° 水平环绕（0°→358°，下一帧回到 0° = 2° 步进）。无转场、无淡入淡出、无交叉叠化；相机 1.1, -7.7, 4.1 → 绕中心一圈，镜头 57 mm；星尘固定在场景中提供视差。
3. **法线接缝在模型上解掉**：用解析自定义法线，而不是 Solidify + Subsurf（后者会让非定向曲面的法线在接缝处断开）。金色“厚度”由沿唯一边界的一条连续发光管线（bevel 0.0115）绘制，所以 360° 任何角度都不再出现那条竖线。旧的 `heal_mobius_seam.py` 已无必要并删除。
4. **页面内嵌控制**：`<video muted loop playsinline preload="auto">` 仅当已融合且未开启 reduced-motion 时 `play()`；`playing` 事件后才淡入视频并隐藏 poster。`重新分离` 时暂停并把 `currentTime` 归 0；再次融合从头播放。回到封面暂停，返回时续播。视频以 `mix-blend-mode: screen` 叠在页面玄黑径向底与网格之上，没有黑框；如果视频起不来，透明 WebP poster 仍在。
5. **reduced-motion**：`display:none` 掉视频，不播放；只显示 poster 与结论/释义，无动画。切换到 reduce 时暂停并回到 poster；解除后若仍在融合页自动续播。

## 已实测（2026-12-24 · ego-browser 1920×1080）

### 视频规格（ffprobe）

| 文件 | 编码 | 尺寸 / 帧率 | 时长 / 帧数 | 色彩 | 大小 |
|---|---|---|---|---|---|
| `mobius_loop.mp4` | H.264 High, yuv420p | 1600×900 / 30 fps | 6.000 s / 180 帧 | BT.709, limited | 2,146,814 B |
| `mobius_loop.webm` | VP9, yuv420p | 1600×900 / 30 fps | 6.000 s / 180 帧 | BT.709, limited | 1,656,964 B |

**循环连续性**（相邻帧 RGB 平均绝对差，0–255）：178→179 = 2.551，**179→0 = 2.507**，0→1 = 2.491——回环接缝与普通相邻帧同级；不是靠淡入淡出遮蔽。

### 页面状态

- 页面首次打开 / 封面：`video.paused=true, currentTime=0, duration=6, readyState=4`；没有自动播放。
- 50% 分裂页：`paused=true, currentTime=0`；没有视频提前露出。
- 点击「点击融合 · 人机共生」：1.4 s 时 `ct=1.40`，1.85 s 时 `ct=2.13`，3.95 s 时 `ct=4.45`，6.9 s 时 `ct=1.46`（已自然跨过 6 s 回环）；`videoClass='mobius-video is-playing'`、`fuseCls='slide slide-fuse is-active is-fused has-video'`、poster `opacity=0`、释义 `opacity=1`。
- 点「重新分离」：`fused=false, has-video=false, video.paused=true, currentTime=0, poster opacity=0`，分裂层恢复。再次融合：从 0 起播，1.6 s 日志 `ct=1.61, paused=false`。
- reduced-motion（`Emulation.setEmulatedMedia`）：`video.display='none', paused=true, has-video=false, poster opacity=1, note opacity=1`；解除后同一状态自动续播，1.27 s 时 `ct=1.27`。
- 版式：1920×1080 下 `scrollWidth == innerWidth == 1920`；poster 完整覆盖 1180×664 区域（x=370..1550, y=118..782），与 video 完全重合；封面 2 个常驻奇点脉冲，融合后 `running=[]`。
- 字体：V5 Serif / V5 Grotesk 均内嵌 `document.fonts.status='loaded'`；两张 1920×1080 Blender RGBA still 与 poster 加载正常。
- 画面：1920×1080 截图确认视频边缘无黑框；50% 与 20% 的文案、按钮状态正常；20% 警告为「排斥工具：只靠碳基硬扛，效率严重掉队，很难在新时代立足」。

## 样板范围（刻意没做）

- 只做了 01 + 13，另外 12 页未改；`O` 总览、激光笔、原有 14 页导航先没搬进样板（铺全量时再加回）。
- 其他页的改造方案仍按 [plan.md](./plan.md)；10 棱镜的 Blender hero 尚未制作。
- 视频在 1600×900 以 30 fps 编码，页内显示 1180×664；这是按投屏 / 笔记本实际观看尺寸取的折中，没做 4K 母版。

## 下一步（等你点头）

方向已确认。2026-12-24 23:00 按计划铺全：先 05/07/09/10，再 03/06/08/11，最后 02/04/12/14；并补 10 棱镜的 Blender still / 视频、全套 QA、独立路由上线与线上核验。