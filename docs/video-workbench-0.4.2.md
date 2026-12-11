# 视频工作台 0.4.2

2026-12-10。包含两批改动：0.4.1 的推挤式详情侧栏，0.4.2 的剪辑时间轴（拖动播放头、入出点裁剪、效果栏断点）。

## 0.4.1 推挤式侧栏

| 项 | 行为 |
| --- | --- |
| 推挤 | 侧栏打开且工作台宽度大于 `360 + 360` 时，看板整体左移让出侧栏宽度，无遮罩，`aria-modal="false"`，焦点不困在侧栏 |
| 换卡 | 侧栏已开时点另一张卡，原地切换（`.vw-swap` 淡入），不再滑入 |
| 高亮 | 打开的卡片加 `.vw-open` 蓝框；400ms 后滚进可视区 |
| 归一化 | `.vw-view` 带 `container:vw/inline-size`，网格按剩余宽度响应；`sheetMaxFor = min(960, 根宽 − 360)` |
| 窄屏 | ≤720 退回全宽覆盖：遮罩 + `aria-modal="true"` + 焦点困住 |
| 宽屏 | 侧栏实底，去掉 blur 和阴影；选区条与 toast 在剩余区域内居中 |

## 0.4.2 时间轴

### 拖动播放头

- 整条时间轴可按住拖动，`setPointerCapture` 跟随指针；拖动中暂停播放并实时 seek，松手恢复拖动前的播放状态。
- 播放头加 12px 圆形把手，命中区左右各扩 8px；悬停显示 `mm:ss` 气泡；拖动时去掉 `left` 过渡。
- `role="slider"`，带 `aria-valuemin/max/now/valuetext`。方向键 ±1 秒，`Shift` ±5 秒，`Home` / `End` 跳到入点 / 出点。

### 入点 / 出点

- 时间轴两端各一个把手（`role="slider"`，方向键 ±1 秒），拖动时实时改写裁剪区间；入点不得越过出点前 1 秒（极短片按 `total/4` 收紧）。
- 区间外压暗；播放时进入 `[in, out]` 之外或越过出点 0.03 秒即回到入点，形成区间内循环。
- 标题的 `0:37 → 0:32` 按裁剪区间与已选效果实时更新：左侧是区间长度（未裁剪时为原片长度），右侧是扣掉去静音、跳切后的预计成品长度。
- 请求体新增可选 `trim: { start, end }`（秒，最多三位小数），只在真正裁剪时发送。

### 后端 `trim`

- `normalizeTrim`：入队时校验存在性（两个有限数字、非负、区间 ≥ 0.5 秒），此时还不知道时长，只做格式校验；`runOne` 拿到 `ffprobe` 时长后再钳制到 `[0, duration]`，左端最多到 `duration − 0.5`。
- `silenceArgs` 在 `-i` 前加 `-ss <start> -t <span>`，静音检测只覆盖裁剪区间；`silenceIntervals` 以区间时长为上界，`trimSilences` 把时间戳平移回区间内 0 起点。
- `renderArgs` 同样在 `-i` 前加 `-ss/-t`，`renderFilters` 的去静音 `select` 与跳切 `mod(t, every)` 都在区间内计算；整段等于原片时不加 `-ss/-t`，保持原有流复制路径。
- 输出名带区间：`原片-clean-10s-35s-xxxxxxxx.mp4`。`/library` 的 render 条目回传 `trim`。
- 错误码：`TRIM_INVALID`（400）。效果与原有约束不变：1–4 个、去静音与跳切互斥。

### 效果栏截断

- `.vw-studio` 加 `overflow:hidden`；效果栏 `overflow-x:hidden`；效果说明与输出摘要允许换行（`overflow-wrap:anywhere`）。
- 断点：>1180 三栏 `176 / 1fr / 264`；≤1040 改为上下堆叠，效果卡在 `auto-fill minmax(240px,1fr)` 网格里排布；≤900 沿用原有堆叠规则。

## 验证

- 单测：`npx vitest run test/video-workbench-server.test.mjs test/video-workbench-client.test.mjs`，138 通过（服务端 88，客户端 50）。新增覆盖 `normalizeTrim` 边界与钳制、`trimSilences`、区间内 `select` 表达式、`-ss/-t` 参数位置、服务端裁剪渲染、指针拖动、键盘步进、入出点与请求体、效果栏提示不截断。
- 真实数据（`/tmp/vw-e2e`，样片《差点以为是块读书的料》0:37）：
  - 悬停出时间气泡；按下拖动实时 seek 到 9.3 秒；拖动时 `transition-duration` 为 0s。
  - 出点拖到 60%、入点拖到 30%，两侧压暗、标题变 `0:11 → 0:11`；`<video>` 在 22.3 秒处回到 11.2 秒循环。
  - 1180 / 1024 / 980 三个宽度：无横向溢出，`开始剪辑` 完整可见（38px 高），效果说明无裁切。
- 真实 ffmpeg 渲染：同一原片提交 `trim { start: 5, end: 20 }` + 去静音，产出 `差点以为是块读书的料 [BV1MYkCzZE7E]-clean-5s-20s-c6dbe72c.mp4`，1920×1080、14.23 秒（15 秒区间内去掉约 0.77 秒静音）、6.5MB，状态 `done`。

## 未验证

- Windows / Linux 的指针捕获与 `-ss` 定位差异。
- 长时间（>1 小时）素材的裁剪定位精度与进度百分比。
- 带 `trim` 的跳切 / 抽帧 / 扫光组合只在单测层面验证参数，未逐个跑真实渲染。
