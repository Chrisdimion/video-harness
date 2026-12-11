# 视频工作台 0.4.0

2026-12-10。把评审通过的 v1 原型（`docs/prototypes/video-workbench-v1/`）落到生产插件：三个 Tab「看板 / 素材 / 剪辑」，详情侧栏可拖宽并内嵌播放，素材库与剪辑台读本机真实文件播放。

## 能力

| 区域 | 行为 |
| --- | --- |
| Tab | 看板 / 素材 / 剪辑，`⌘1` `⌘2` `⌘3` 切换，切换时内容回到顶部 |
| 详情侧栏 | 左缘拖宽 360 到 min(960, 工作台宽 − 320)，默认 432；双击复位；方向键每步 24，`Shift` 96；宽度存 `localStorage` 的 `dsh-video-workbench.sheetW`。工作台宽 ≤ 900 时侧栏铺满、隐藏手柄。正文按侧栏宽度切换一栏或两栏 |
| 侧栏播放 | 点封面就地播放：已下载走本机 `/media` 的 `<video>`，未下载走 `player.bilibili.com` iframe；`Esc` 先退出播放再关侧栏 |
| 素材 | 原片与成片网格，默认只显示封面；点卡片打开播放层（原生 `<video controls>`），可去剪辑、在 Finder 中显示、看总结；清除记录需确认 |
| 剪辑 | 选一条原片，16:9 预览、原片/剪辑后切换、时间轴、四种效果开关；开启去静音时防抖调用 `/analyze` 在时间轴标出静音段；底部剪辑队列 |

实现分两路并行：后端与数据接口由 GPT-6.2-astra 子代理完成（`index.js`、`lib/media.js`、`lib/library.js`），前端由 Claude Opus 5.5 子代理完成（`client.js`）。

## 前后端接口约定

前缀统一 `/api/video-workbench`。旧接口（`/state`、`/board`、`/downloads*`、`/renders*`、`/summaries`、`/accounts*`、`/watches*`、`/settings`、`/video`、`/fans`）保持不变。

### `GET|HEAD /media?kind=source|render&id=<uuid>`

播放本机文件，给 `<video src>` 直接用。

- `kind=source`：`state.downloads` 里 `status === 'done'` 的条目，读 `file`。
- `kind=render`：`state.renders` 里 `status === 'done'` 的条目，读 `output`。
- 只认 id，不接受路径；文件不存在或不是普通文件 → 404 `MEDIA_NOT_FOUND`；参数非法 → 400 `MEDIA_INVALID`。
- 支持单段 `Range: bytes=a-b` / `bytes=a-` / `bytes=-n`：206 + `content-range` + `content-length`；越界 416 + `content-range: bytes */size`；多段或无法解析时退回 200 整文件。
- 头：`accept-ranges: bytes`、`content-type`（mp4/m4v→`video/mp4`，webm→`video/webm`，mkv→`video/x-matroska`，mov→`video/quicktime`，flv→`video/x-flv`，其他 `application/octet-stream`）、`cache-control: no-store`。HEAD 不带 body。
- 流式读取（`fs.createReadStream` → Web `ReadableStream`），客户端断开时关闭文件句柄。

### `GET /library`

素材 Tab 与剪辑 Tab 的数据源。

```json
{
  "items": [LibraryItem],
  "stats": { "sources": 1, "renders": 1, "active": 0, "failed": 0, "bytes": 25600000 },
  "dir": "/Users/x/Downloads/视频工作台",
  "tools": { "ytDlp": true, "ffmpeg": true, "ffprobe": true }
}
```

`stats.sources` / `stats.renders` 只数 `done` 且文件存在的条目；`active` 是排队与进行中的下载加剪辑；`failed` 是失败、中断的下载加剪辑；`bytes` 是存在文件的大小合计。

`LibraryItem`：

| 字段 | 说明 |
| --- | --- |
| `id` | 下载或剪辑条目 id |
| `kind` | `source`（下载的原片，含所有状态）或 `render`（剪辑成片，含所有状态） |
| `downloadId` | 原片 id；`source` 等于 `id`，`render` 为其来源 |
| `bvid` / `title` / `author` / `mid` / `fans` / `pic` / `typename` | 来自 `state.videos[bvid]`；`render` 经来源下载取 bvid；缺失为 `null`，`title` 回退到条目自身 |
| `status` | 原样透传：下载 `queued/running/done/failed/cancelled/interrupted`，剪辑 `queued/running/done/failed/cancelled` |
| `progress` | 0–100，与 `/downloads`、`/renders` 一致 |
| `error` / `message` | 错误码与说明，无则 `null` |
| `effects` | 仅 `render`，规范化后的效果数组；`source` 为 `null` |
| `file` | 完成且存在的绝对路径，否则 `null` |
| `exists` | 文件当前是否存在 |
| `size` | 字节数，`stat` 得到；未完成为 `null` |
| `duration` | 秒，完成且存在时用 ffprobe，否则回退到视频元数据，再无则 `null` |
| `width` / `height` / `codec` / `fps` | ffprobe 首个视频流；拿不到为 `null` |
| `createdAt` / `finishedAt` | 毫秒时间戳 |
| `mediaUrl` | 完成且存在时为 `/api/video-workbench/media?kind=…&id=…`，否则 `null` |

排序：新→旧（`finishedAt || createdAt`）。ffprobe 结果按 `path + size + mtimeMs` 缓存在内存；ffprobe 缺失或失败时这些字段为 `null`，接口不报错。单次 ffprobe 超时 8 秒，并发不超过 2。

### `GET /analyze?downloadId=<uuid>&threshold=35&minSilence=0.4`

剪辑 Tab 时间轴的静音段。

```json
{ "duration": 37.2, "silences": [{ "start": 3.1, "end": 3.9 }] }
```

- 只接受 `status === 'done'` 且文件存在的下载；否则 404 `MEDIA_NOT_FOUND`。
- `threshold` 20–60、`minSilence` 0.1–3，越界 400 `PARAMS_INVALID`；缺省用默认值。
- 复用 `lib/renders.js` 的 `silenceArgs` / `silenceIntervals`；按 `path + size + mtimeMs + threshold + minSilence` 缓存；同一 key 并发请求合并；超时 60 秒 → 504 `ANALYZE_TIMEOUT`；ffmpeg 缺失 → 409 `FFMPEG_MISSING`。

## 界面

见 `docs/prototypes/video-workbench-v1/README.md` 与 `DESIGN.md`。

与原型的差异：

- 播放用原生 `<video controls>`，不做原型里的自绘进度条。
- 没有成片时，「剪辑后」预览只叠加扫光；跳切和去静音只体现在时间轴上。
- 多选框放在卡片右上角，避开「新增 / 低粉爆款」徽标。
- `/library` 读取失败时退回 `/state` 的下载记录，此时卡片不能播放。
- 未做：iframe 被拦截时的降级面板、素材页「去看板挑选」、筛选页签数字、剪辑预计耗时。

## 已验证

| 检查 | 证据 |
| --- | --- |
| 单测与接口 | `video-workbench-server` 85 项 + `video-workbench-client` 46 项，共 131 项通过 |
| 真实数据联调 | 复制真实 state、挂载真实 `index.js` 的浏览器脚本 20/20 通过：31 张卡片、侧栏拖宽 432→812 与双击复位、两级 `Esc`、本机 `<video>` duration 37.22、iframe 指向 `player.bilibili.com`、素材播放层 1920 宽可拖动、剪辑开去静音请求 `/analyze`、无页面错误 |
| `/media` | Range 头尾 1KB / 2KB 与原文件逐字节一致；越界 416；HEAD 200；未知 id 404 `MEDIA_NOT_FOUND`；非法 kind 400 `MEDIA_INVALID` |
| `/analyze` | 实测 1.44s，检出静音段 16.70–17.71s；`threshold=99` 返回 400 `PARAMS_INVALID` |
| DSH Desktop 真机 | 重启后加载新版：三个 Tab 与计数正常；B 站 iframe 在 Electron 内正常播放；素材原片（1080p AV1）经宿主 `/media` 正常解码播放；`⌘3` 进入剪辑台 |
| 依赖 | 新增文件只引用 Node 内置模块与包内文件；外部 import 与 0.3.0 相同 |
| 语法 | `node --check` 于 `index.js`、`client.js`、`lib/*.js` 通过 |

## 安装

`npm pack` 得到 `dsh-video-workbench-0.4.0.tgz`（23 个文件，102.8 kB）。沿用 0.3.0 的方式，把 `client.js`、`index.js`、`lib/`、`README.md`、`LICENSE`、`cordis.patch.yml` 替换进 DSH Desktop 的 `dsh-video-workbench+0.2.1+0b885d1e16a6` generation 槽位；槽位 `package.json` 的 version 保持 0.2.1 与 `generation.json` 对应，只同步 description。替换前把 0.3.0 整包备份到 `harness/video-workbench/backups/0.3.0-20261210-144021/`（`.generations/trash/` 会被应用清空，不再放那里）。用户数据 `harness/video-workbench/state.json` 未动。替换后正常退出并重开 DSH Desktop 使后端生效。

回滚：把备份目录里的 `dsh-video-workbench/` 拷回槽位的 `node_modules/`，再重启 DSH Desktop。

## 未验证

- 拖宽手柄的真机手感：当前 DSH 窗口下工作台宽度不足 900，侧栏处于铺满模式。
- HEVC 源、4K、长视频（>30 分钟）的播放和 `/analyze` 耗时。
- B 站 iframe 在未登录、地区限制或被拦截时的表现。
- Windows / Linux。
