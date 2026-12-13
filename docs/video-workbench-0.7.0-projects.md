# 视频工作台 0.7.0：片子（project）与发布包

0.7.0 把「看板 → 选题 → 素材 → 剪辑」串成一条线：一部**片子**（project）记住它从哪个选题来、盯哪个 B 站监控、用哪些原片、剪了哪些成片、发布包写成什么样、最后发到哪个链接。

一期（片子主线）与二期（发布包）同版落地，接口契约见下。两个并行开发任务的边界：

- **后端**只能改 `lib/projects.js`（新）、`lib/covers.js`（新）、`lib/store.js`、`index.js`、`lib/renders.js`、`lib/media.js`、`test/video-workbench-projects.test.mjs`（新），可在 `test/video-workbench-server.test.mjs` 追加用例。
- **前端**只能改 `client.js` 与 `test/video-workbench-client.test.mjs`。

## 数据形状

`state.projects: Project[]`，`state.activeProject: string | null`。

```jsonc
{
  "id": "uuid",
  "title": "农村赶集",                 // 1–60 字，控制字符剥掉
  "targets": ["tiktok"],              // 1–2 个，取自 youtube / tiktok，去重
  "topic": {                          // 可为 null（手动新建的片子）
    "id": "tc-…", "title": "…", "why": "…",
    "platforms": ["youtube", "reddit"], "url": "https://…"
  },
  "watchId": "uuid | null",
  "downloadIds": ["uuid"],
  "renderIds": ["uuid"],
  "publish": {                        // 生成发布包后才有
    "ytTitle": "…", "tkTitle": "…", "description": "…",
    "tagsYt": ["…"], "tagsTk": ["…"],
    "transform": "重剪节奏 + 中文字幕 + 英文标题",   // 改造方式，发布前必填
    "sources": [{ "url": "https://www.bilibili.com/video/BV…", "title": "…", "author": "…", "license": "转载·需授权" }],
    "coverAt": 12.34, "coverFile": "/abs/path.jpg",
    "checks": { "title": true, "description": true, "tags": true, "aspect": true, "duration": false, "source": true, "transform": true, "cover": false, "license": true },
    "links": { "youtube": null, "tiktok": "https://www.tiktok.com/@…/video/…" },
    "at": 1765000000000
  },
  "createdAt": 1765000000000,
  "updatedAt": 1765000000000
}
```

### stage 是派生值，不落盘

按顺序取第一个命中的：

1. `published`：`publish.links.youtube || publish.links.tiktok`
2. `package`：`renderIds` 里至少有一条 `status === 'done'` 的成片
3. `clip`：`downloadIds` 里至少有一条 `status === 'done'` 的原片
4. `reference`：`downloadIds` 非空
5. `topic`：其余

`ProjectView` 在存储字段外附加 `stage`、`counts`、`coverUrl`：

```jsonc
{
  "…": "上面的全部字段",
  "stage": "clip",
  "counts": { "downloads": 3, "downloadsDone": 2, "renders": 1, "rendersDone": 0 },
  "coverUrl": "/api/video-workbench/media?kind=cover&id=<projectId>&at=12.34"
}
```

`coverUrl` 只在 `publish.coverFile` 存在时给，否则 `null`。

### 容量

`LIMITS.projects = 50`。`sanitize` 丢弃形状不对的条目；`prune` 保留最后 50 条，`activeProject` 指向不存在的 id 时置 `null`。

## 路由

全部挂在 `API_PREFIX` 下，沿用现有 `route()` 包装（`assertSameSite` + `readJson` + `WorkbenchError`）。错误码用 `error.code`。

### `GET /projects`

```json
{ "projects": [ProjectView], "activeProject": "uuid|null" }
```

### `POST /projects`

```jsonc
{ "title": "农村赶集", "topic": { … } | null, "targets": ["tiktok"], "watch": true }
```

- `targets` 必填，1–2 个，只收 `youtube` / `tiktok`；否则 400 `PROJECT_INVALID`。
- `title` 可省：取 `topic.title` 截 60 字；都没有时用「未命名片子」。
- `watch !== false` 时自动建一个关键词监控：`name = title.slice(0, 40)`，`keywords = [title.slice(0, 40)]`，`days: 7`，`pages: 2`，其余走 `watchInput` 默认值；`watchId` 写回片子。监控数到 `LIMITS.watches` 时**跳过建监控但不失败**，`watchId` 为 `null`。
- 新建后把 `activeProject` 指向它。
- 超过 50 条 → 409 `PROJECT_LIMIT`。
- 返回 `{ project, projects, activeProject }`。

### `POST /projects/update`

```jsonc
{ "id": "uuid", "title"?: "…", "targets"?: ["youtube"], "topic"?: { … }, "transform"?: "…" }
```

只改传了的字段，`updatedAt` 刷新。`transform` 只改 `publish.transform` 并重算 `checks.transform`，不触发模型；没有 `publish` 时传 `transform` → 409 `PROJECT_NEEDS_PACKAGE`。找不到 → 404 `PROJECT_NOT_FOUND`。

### `POST /projects/delete`

`{ "id": "uuid" }` → `{ projects, activeProject }`。只删片子，监控、下载、成片都留着。

### `POST /projects/active`

`{ "id": "uuid" | null }` → `{ activeProject }`。

### `POST /projects/attach`

`{ "id": "uuid", "bvids": ["BV…"] }`

- 复用 `bvids()` 校验（1–50 条）。
- 调 `downloads.enqueue(ids)`，再按 bvid 从最新 state 找回 `downloadId`（同 bvid 取 `createdAt` 最新的那条），去重后并入 `downloadIds`。
- 返回 `{ project, downloads }`。

### `POST /projects/detach`

`{ "id": "uuid", "downloadId": "uuid" }` → `{ project }`。从 `downloadIds` 移除，不动文件。

### `POST /projects/package`

`{ "id": "uuid", "renderId"?: "uuid" }` → `{ project }`

1. 选片：显式 `renderId`（必须是本片子的、`done` 的成片）→ 否则取 `renderIds` 里最新一条 `done`。没有 → 409 `PROJECT_NEEDS_RENDER`。
2. 素材来源：`downloadIds` → `downloads` → `state.videos[bvid]`，每条 `{url: https://www.bilibili.com/video/<bvid>, title, author, license: '转载·需授权'}`，最多 8 条。
3. 模型：复用 `lib/topics.js` 里 `prepareCall` / `streamText` 的做法（`ctx.get('llm')` + `ctx.get('agentDefaultModel').currentSelection()`），无模型 → 409 `MODEL_REQUIRED`。系统提示要求只输出 JSON：

```jsonc
{
  "ytTitle": "≤100 字，英文优先，含钩子",
  "tkTitle": "≤100 字，更口语，可带 1 个 emoji",
  "description": "≤1200 字，简介 + 章节/看点 + 素材来源署名",
  "tagsYt": ["3–15 个，每个 ≤30 字，不带 #"],
  "tagsTk": ["3–10 个，每个 ≤20 字，不带 #"],
  "transform": "≤300 字，说明改了什么：节奏/字幕/画幅/配音/信息补充"
}
```

逐字段校验，缺字段或超长 → 502 `PACKAGE_INVALID`。

4. `checks` 由后端确定性算出（不信任模型）：

| key | 通过条件 |
| --- | --- |
| `title` | `ytTitle` 与 `tkTitle` 都非空（只填目标平台的那份也算通过） |
| `description` | 去空白后 ≥40 字 |
| `tags` | 目标平台各自 ≥3 个标签 |
| `aspect` | 选中的成片 `aspect` 是 `9:16` 或 `16:9` |
| `duration` | 成片 `duration` 存在且 ≤600s；含 `youtube` 目标时 ≤180s |
| `source` | `sources` 非空 |
| `transform` | `transform` 非空 |
| `cover` | `publish.coverAt` 非空 |
| `license` | `sources` 每条都有 `license` |

`checks.duration` 失败不影响保存，只作为界面提示。

`POST /projects/package` 只生成一次；再次调用覆盖 `publish`（保留已有 `links` 与 `coverAt`）。

### `POST /projects/publish`

```jsonc
{ "id": "uuid", "platform": "youtube", "url": "https://…" }
```

- `platform` 不在 `youtube` / `tiktok` → 400 `PROJECT_INVALID`。
- 无 `publish` → 409 `PROJECT_NEEDS_PACKAGE`。
- `publish.transform` 为空 → 409 `PROJECT_NEEDS_TRANSFORM`。
- `url` 必须 `https:`，且 host 匹配：
  - youtube：`youtube.com` / `www.youtube.com` / `m.youtube.com` / `youtu.be`
  - tiktok：`tiktok.com` / `www.tiktok.com` / `vm.tiktok.com`
  否则 400 `PACKAGE_LINK_INVALID`。
- 写入 `links[platform]`，刷新 `publish.at` 与 `updatedAt`。

### `POST /projects/export`

`{ "id": "uuid" }` → `{ dir, files, warnings }`

把发布包落成一个可直接交给「麦田」的目录 `<下载目录>/发布/<片子>-<id 前 8 位>/`：

- `成片.mp4`：最近一条 `done` 成片的副本。
- `封面/cover-16x9.jpg`：发布包已选封面（1280×720 居中裁切）。
- `发布素材.md`：人读版，分 YouTube / TikTok 两段，标签已补 `#`。
- `publish.json`：机读版，YouTube 段可直接自动填，TikTok 只出文案，最后一步由人点发布。

没有发布包 → 409 `PROJECT_NEEDS_PACKAGE`；没有成片 → 409 `PROJECT_NEEDS_RENDER`；落盘失败 → 503 `EXPORT_UNAVAILABLE`。

### `GET /projects/cover?id=<projectId>&at=<seconds>`

- `at` 取 0–86400，最多两位小数；非法 → 400 `COVER_INVALID`。
- 选片同上（最新 `done` 成片）；没有 → 409 `PROJECT_NEEDS_RENDER`。
- 用 ffmpeg 抽一帧到 `<downloadDir>/封面/<projectId>-<centiseconds>.jpg`，画布固定 1280×720（`force_original_aspect_ratio=increase` 后居中裁切，竖版成片也是 16:9），`-q:v 3`，已存在直接复用。
- 无 ffmpeg → 503 `COVERS_UNAVAILABLE`。
- 写入 `publish.coverAt` / `publish.coverFile`，同时补 `checks.cover = true`。
- 返回 `{ coverUrl }`。

抽帧参数与路径集中在 `lib/covers.js`：`coverFile(directory, id, at)`、`coverArgs({ file, at, output })`、`buildCover({ file, at, output, ffmpeg, spawnImpl, signal })`。

### `GET /media?kind=cover&id=<projectId>&at=<seconds>`

`lib/media.js` 的 `MEDIA_KINDS` 加 `['cover', 'project']`。`resolve` 走 `covers.coverFile(...)` 直接定位文件（不依赖 state 里的 `coverFile`），文件不存在 → 404 `MEDIA_NOT_FOUND`。响应必须支持 `HEAD` 与 Range（沿用现有 `headers` / `streamBody`）。

### `GET /state`

payload 追加：

```jsonc
{ "projects": [ProjectView], "activeProject": "uuid|null" }
```

## 渲染画幅

`POST /renders` 新增可选字段：

- `aspect`: `source`（默认）| `9:16` | `16:9`
- `fit`: `pad`（默认，黑边）| `crop`（居中裁切）
- `projectId`: 可选；传了且片子存在，就把新 render 的 id 并入该片子 `renderIds`

校验失败 → 400 `RENDER_INVALID`。

`lib/renders.js`：

```js
export function canvasSize(aspect) {
  return aspect === '9:16' ? { width: 1080, height: 1920 }
    : aspect === '16:9' ? { width: 1920, height: 1080 }
      : null
}
```

`renderFilters({ effects, duration, silences, trim, aspect, fit })` 在 `fps` 之后追加：

- 9:16 crop → `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920`
- 9:16 pad → `scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=black`
- 16:9 同理换成 `1920:1080`

注意：

- 扫光叠加层必须缩放到**最终画布**。`runOne` 里 `canvasSize(render.aspect)` 有值时，`renderArgs` 传画布宽高，否则传 probe 宽高。
- `outputName` 在画幅非 `source` 时加 `-9x16` / `-16x9` 后缀。
- 成片完成后再 probe 一次**输出文件**，把真实成片时长写回 `duration`；probe 失败才退回时间窗估算（有 `trim` 用 `end - start`，否则用原片时长）。发布包 `checks.duration` 和麦田 `durationSec` 都依赖它，写原片时长会导致去静音 / 裁剪后的判断失真。
- 旧记录没有 `aspect` / `fit` 时按 `source` 处理，不能报错。

## 前端（client.js）

只改 `client.js` 和 `client` 测试。数据从 `/state` 的 `projects` / `activeProject` 来，动作全部走上面的路由。

### 1. 顶部片子条

有 `activeProject` 时，在 Tab 条下方固定一行：

```
片子：农村赶集   [TikTok]   ✓选题 ─ ✓找参考 ─ ●剪片中 ─ ○发布包 ─ ○已发布   [下一步·去剪辑]   [切换] [新建] [×]
```

- 步骤由 `stage` 映射：`topic / reference / clip / package / published`，已过为 `✓`、当前为 `●`、未到为 `○`。
- 「下一步」按 stage 走：`topic` → 看板（带 `watchId` 过滤）；`reference` → 素材；`clip` → 剪辑；`package` → 打开发布包；`published` → 打开最近的回填链接。
- 「切换」列出其它片子，「新建」开新建对话框，「×」清 `activeProject`（只清选中，不删片子）。

### 2. 选题中心「开做」

每行选题与右栏详情都有「开做这条」：

- 弹小对话框：标题（预填选题标题，可改）、目标平台（YouTube / TikTok 复选，默认 TikTok）。
- 提交 `POST /projects`，成功后刷新快照、切到看板并应用新监控。
- 模型/接口失败时 toast 错误，不关对话框。

### 3. 看板「加入片子」

- 有 `activeProject` 时，页头显示「本片已收 3 条」+「只看本片监控」开关（默认开，按 `watchId` 过滤）。
- 底部选择条新增「加入片子」，调 `POST /projects/attach`，成功后跳素材并 toast「已加入 3 条」。
- 没选片子时按钮变成「加入片子…」，先弹片子选择/新建。

### 4. 素材库按片子筛选

- 有 `activeProject` 时，顶部 chip：`全部` / `这个片子`（默认后者）。
- 过滤：source 看 `downloadIds`；render 看其 `downloadId` 是否属于本片，或 `renderIds` 直接命中。
- 原片卡片加「去剪辑」，成片卡片加「发布包」。

### 5. 剪辑台画幅

- 目标平台来自 `activeProject.targets`，页头提示「目标 TikTok · 建议 9:16，≤10 分钟」/「目标 YouTube · 建议 9:16 竖版 Shorts，≤3 分钟」。
- 画幅选择：`原画` / `9:16 竖屏` / `16:9 横屏`；选了非原画时出现填充方式：`黑边` / `裁切`。
- 提交 `/renders` 带上 `aspect`、`fit`，有片子时带 `projectId`。
- 成片卡片展示画幅标签（`9:16` / `16:9`）。

### 6. 发布包

从片子条第 4 步、素材成片卡片、剪辑成片卡片都能打开。右侧 sheet（宽屏）/全屏（≤720px）：

- **标题**：YouTube / TikTok 两行，各自「复制」。
- **简介**：多行文本 + 「复制」。
- **标签**：两行 chip + 「复制」（复制时补 `#`）。
- **封面**：4 个候选帧（成片时长 15% / 40% / 65% / 90%，至少间隔 1s），点一下 `GET /projects/cover` 并显示 `<img>`；当前封面高亮。
- **原片来源**：每条 `title · author · 授权`，链接可点开 B 站原片。
- **改造方式**：必填输入框 + 「保存」，调 `POST /projects/update` 的 `transform`（不重新调模型），保存后重算自检。
- **自检**：9 项列表，`✓` / `!`，失败的给一句怎么修。
- **回填链接**：YouTube / TikTok 各一个输入 + 「保存」，调 `POST /projects/publish`；成功后片子条进到 `published`。

没有发布包时先显示「生成发布包」按钮；生成中禁用并显示进度文案。所有复制按钮用现有复制工具（`navigator.clipboard` 失败时回退 textarea）。

## 导出给麦田

`POST /projects/export` 只生成麦田的输入目录，不调用麦田运行时，也不负责发布。目录位于下载目录下的 `发布/<safeTitle>-<id前8位>/`，其中标题会清洗为可用于文件夹名的文本：

```text
发布/<safeTitle>-<id前8位>/
├── 成片.mp4
├── 封面/
│   └── cover-16x9.jpg
├── 发布素材.md
└── publish.json
```

`成片.mp4` 是已完成成片的副本，封面存在时才会复制 `封面/cover-16x9.jpg`。`发布素材.md` 同时给出 YouTube 的标题、简介、标签和手工发布 TikTok 所需的标题、正文、标签；简介中的素材来源署名来自发布包的 `sources`。

`publish.json` 对齐麦田 `make-publish.mjs` 的输入输出形状，只把 YouTube 写进标准的 `platforms` 字段。TikTok 放在 `manualTiktok` 非标准字段，是因为麦田的校验器只识别它支持的平台；该字段用于保留人工发布所需文案，并由麦田原样保留。

这条边界是「只填不发」：导出会复制文件、写 Markdown 和 JSON，后续仍需用户在麦田中生成发布配置并由用户自行完成平台发布。导出接口不会上传视频、调用平台 API，也不会写入 YouTube 或 TikTok 的发布链接。

### 7. 文案

新增文案全部中英各一份，键必须成对出现；不能出现只在一侧字典里的键。已有 `t()` 绑定，不要硬编码中文到 JSX。

## 测试要求

后端 `test/video-workbench-projects.test.mjs` 至少覆盖：

- `projectInput`：targets 为空 / 非法平台 / 标题超长 / 控制字符。
- stage 五档派生，含"有源片未 done → reference"。
- `POST /projects` 自动建监控、监控满时不失败。
- `attach` 去重、`detach`。
- `package`：无成片 409、无模型 409、字段校验 502、9 项 checks 的通过与失败各至少一例、`transform` 覆盖。
- `publish`：非法域名、空 transform 409、成功写 links。
- `cover`：`at` 校验、路径生成、重复请求复用。
- 渲染：`canvasSize`、`renderFilters` 三种画幅的滤镜串、`outputName` 后缀、旧记录按 `source`。

前端 `test/video-workbench-client.test.mjs` 至少覆盖：

- 有 `activeProject` 时片子条出现，步骤状态与 `stage` 一致。
- 「加入片子」点击后 POST 到 `/projects/attach`，body 带当前选中的 bvids。
- 剪辑台画幅选择把 `aspect: '9:16'` 写进 `/renders` 请求。
- 发布包 sheet 渲染 9 项自检与 4 个封面候选。

## 验收

1. `npx vitest run` 全绿。
2. 真机走一遍：选题「开做」→ 看板出现同名监控 → 选 2 条加入片子 → 素材只剩这 2 条 → 剪辑选 9:16 渲染 → 发布包生成 → 换封面 → 回填一条 TikTok 链接 → 片子条显示「已发布」。
3. 截图确认：片子条、9:16 成片、发布包 sheet。
