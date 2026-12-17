# 视频工作台 0.10.0：灵感库（萌宠爆笑点）

新增第六个工作区 **灵感**：收藏萌宠视频，自动下载、分类、描述内容、拆出带时间的爆笑点，形成可检索的创作灵感库。

## 问题

创作萌宠视频时，参考片散落在 X 收藏、B 站、抖音、小红书等平台；一条条看过之后只记得「好笑」，却很难再找到「哪个瞬间好笑、为什么好笑、怎么借鉴」。这个版本把「收藏 → 下载 → 拆解 → 检索」放在同一个工作区里。

## 能力

### 导入

- **单条 / 多条链接**：顶部输入框粘贴视频链接，支持 X / Twitter、B 站（含 b23.tv）、YouTube、TikTok、抖音、小红书、Instagram、Reddit、Facebook、Vimeo。链接会规范化去重：X 统一为 `x.com/i/status/<id>`，B 站保留 BV/av 与分 P，YouTube 统一为 `watch?v=<id>`。
- **批量 / X 收藏**：点击「批量 / X 收藏」打开导入面板：
  - 粘贴多条链接、粘贴 X 收藏导出的 JSON / CSV / TXT 文本；
  - 或选择导出文件（`.json/.csv/.txt/.html/.md`），客户端会先从文件里提取支持的链接再填入；
  - 一次最多 50 条；超出时给出提示并禁用提交；
  - 面板里有「打开 X 收藏」入口。
- 已存在的链接自动跳过；失败或已取消的链接再次导入会自动重排队。

> X 收藏本身需要登录。这一版不做自动读取 X 书签（需要 X 登录态或 OAuth），走「导出文件 / 批量粘贴链接」导入。X 视频下载会复用设置里已有的「浏览器 Cookie」，需要登录才能看的帖子先到设置里选择浏览器。

### 下载与拆解

每条灵感按顺序一次处理一条：

1. `yt-dlp` 下载（`-f bv*+ba/b --merge-output-format mp4 --no-playlist`），保存到 `下载目录/灵感/`；
2. `ffprobe` 读时长与画幅，`ffmpeg` 抽一张 16:9 卡片封面到 `下载目录/灵感/封面/`（竖屏视频用模糊底 + 居中完整画面，避免裁掉主体）；
3. 本机 `whisper.cpp` 转写（`-l auto`，不预设中文提示；5 分钟英文样片实测可正确转写英文）；
4. `ffmpeg` 场景检测抽 6 张关键帧（标注 `关键帧 mm:ss`）；
5. 宿主默认模型（`summaryReasoningEffort` 优先 `medium`）读取元数据 + 转写 + 关键帧，返回：

- `pet`：猫 / 狗 / 其他 / 未知
- `genre`：反差搞笑 / 拟人剧情 / 意外翻车 / 配音整活 / 日常萌态 / 创意特效 / 其他
- `tags`：最多 8 个检索词
- `summary`：内容描述
- `hook`：开头 3 秒抓人的点
- `funnyPoints`：最多 6 条，每条 `{ t, moment, why, craft }`，`t` 为 `mm:ss`，超出时长的会被忽略时间码
- `idea`：可衍生的原创萌宠视频点子

### 浏览与使用

- 卡片：封面、平台、时长、宠物类型 / 内容类型 / 标签、内容描述、爆笑点数量和第一条爆笑点；进行中显示「排队中 / 下载中 xx% / 识别语音 / 理解画面」，失败显示错误并可重试。
- 筛选：关键词搜索覆盖标题、作者、简介、标签、描述和爆笑点文本；按宠物、内容类型、标签筛选。
- 详情：本地视频播放（`/media?kind=inspiration`）、来源链接、作者、时长、播放/点赞（有则显示）；爆笑点按条目展示「发生了什么 / 为什么好笑 / 可借鉴」，点时间码跳到对应画面；显示拆解依据（标题 / 语音 / 画面）。
- 操作：复制灵感文本、原帖打开、在文件夹中显示、重新拆解、取消、删除（连同 `下载目录/灵感` 内的视频和封面一起删除）。
- 会自动轮询刷新进度（进行中 1.5 秒，空闲 8 秒）。

## 数据与接口

### state.inspirations

上限 `LIMITS.inspirations = 200`；旧 `state.json` 没有该字段时按 `[]` 读取；损坏或残缺的单条会被丢弃或裁剪，不会让整个状态文件失效。

```jsonc
{
  "id": "uuid",
  "url": "https://x.com/i/status/123",
  "platform": "x",
  "title": "…", "author": "…", "description": "…",
  "duration": 12.5, "width": 720, "height": 1280, "size": 141228774,
  "file": "/…/下载/视频工作台/灵感/标题 [id].mp4",
  "cover": "/…/下载/视频工作台/灵感/封面/<id>.jpg",
  "metrics": { "play": 1200000, "like": 88000, "comment": 420, "share": 130 },
  "status": "queued | downloading | analyzing | done | failed | cancelled",
  "error": "CODE | null", "message": "… | null",
  "analysis": {
    "pet": "猫", "genre": "反差搞笑", "tags": ["橘猫", "偷吃"],
    "summary": "…", "hook": "…", "idea": "…",
    "funnyPoints": [{ "t": "00:03", "moment": "…", "why": "…", "craft": "…" }],
    "basis": ["meta", "asr", "frames"],
    "asr": { "status": "done | failed | skipped", "model": "…", "reason": "…", "ms": 21147 },
    "frames": { "status": "done | failed | skipped", "count": 6, "scenes": 55, "at": ["00:17", "…"] },
    "model": "…", "generatedAt": 1797506522131, "elapsedMs": 132794
  },
  "createdAt": 1797506400000, "updatedAt": 1797506522131, "finishedAt": 1797506522131
}
```

### 路由

- `GET /inspirations` → `{ items }`（按创建时间倒序，合并内存里的 `progress` / `stage` 和 `hasFile` / `hasCover`）
- `POST /inspirations` `{ text }` 或 `{ urls: [] }` → `{ items, added, skipped }`；支持最大 512 KiB 请求体；错误 `INSPIRATION_NO_LINKS` / `INSPIRATION_TOO_MANY` / `INSPIRATION_LIMIT`
- `POST /inspirations/action` `{ id, action }`，`action` = `retry | cancel | delete | reveal` → `{ items }`
- `GET /media?kind=inspiration&id=<id>` / `kind=inspiration-cover&id=<id>`：沿用现有 media 路由，支持 Range、ETag、HEAD
- `GET /state` 新增根字段 `inspirationCount`，供 Tab 角标显示

## 降级策略

- 缺少 `yt-dlp` / `ffmpeg`：任务标记失败（`YTDLP_MISSING` / `FFMPEG_MISSING`），已下载的其他条不受影响。
- 没有语音或转写失败：`analysis.asr.status = failed`，继续用元数据 + 关键帧拆解；`basis` 相应少掉 `asr`。
- 模型不支持图片 / 没有附件服务 / 关键帧失败：退回纯文本拆解，`analysis.frames` 记录跳过或失败原因；图片请求被拒时重试一次纯文本。
- 缺少默认模型：任务失败为 `MODEL_REQUIRED`，但视频、封面和元数据保留，设置好模型后点「重试」会跳过下载只重跑拆解。
- 启动时若卡在 `downloading` / `analyzing`：标记 `INSPIRATION_INTERRUPTED`，视频保留可重试；`queued` 的会自动继续。
- 取消会杀正在跑的 `yt-dlp` / `ffmpeg` / `whisper` 子进程并中断模型调用，已下载的文件保留。
- 单条任务 20 分钟超时；ASR 与模型各有独立超时。

## 验证

- `npx vitest run`：10 个测试文件、413 项通过（基线 386，新增 27 项）。
  - 新增 `test/video-workbench-inspirations.test.mjs` 21 项：平台识别与链接规范化、X 收藏导出文本提取、模型输出解析与时间码校验、yt-dlp 参数与 Cookie 优先级、封面参数、ASR 自动语言、完整下载/转写/抽帧/模型链路、重复导入与失败重试、分析失败保留视频并跳过重下、ASR 失败降级、文本模型路由、取消运行中与排队任务、启动恢复、导入上限、关键帧附件与图片被拒重试、媒体路由与旧 state 兼容。
  - 客户端新增 6 项：灵感卡片与统计、按宠物/类型/标签/搜索筛选、粘贴链接加入、X 收藏文本/文件导入与 50 条上限、详情播放/时间码跳转/复制/删除确认、失败重试与下载进度/取消。
  - 既有 Tab 断言更新为 6 个 Tab，中英文文案键对齐。
- 真实数据（独立 Node 脚本，真实 `yt-dlp` / `ffmpeg` / `ffprobe` / `whisper-cli`，模型用桩）：
  - 用匿名 X 链接 `https://x.com/seanfenlon/status/2128688863250157910` 跑完整链路：下载 1080p 约 135 MiB（5 分钟猫合集），`ffprobe` 读到时长为 292.7s，生成 16:9 封面（22 KB），场景检测 55 个切点并抽出 6 帧（`00:17 / 01:04 / 02:11 / 02:58 / 03:40 / 04:37`），`whisper-cli -l auto` 21.1 秒转写出英文旁白，模型请求收到 6 张图片附件。
  - 封面构图用真实竖屏视频验证：模糊底 + 居中完整画面，没有裁掉主体。
- DSH Desktop 真机（重启后加载 0.10.0）：
  - 粘贴 B 站链接 `https://www.bilibili.com/video/BV1dHkez5Eq2`（149s，猫题材 AI 短片），下载 15.5 MB，`whisper-cli` 17.3 秒完成中文转写，场景检测 54 个切点并抽 6 帧，宿主真实默认模型约 120 秒返回结果：`pet=猫`、`genre=拟人剧情`、6 个标签、内容描述、4 条带 `mm:ss` 的爆笑点、`idea`，依据 `meta+asr+frames`。
  - UI 验收：Tab 角标、卡片封面 / 分类 / 爆笑点预览、宠物 / 类型 / 标签查询筛选、详情内嵌视频播放、点 `00:22` 时间码跳转到对应画面并起播、导入面板粘贴 3 条链接去重后显示「识别到 2 条链接」均正常。
- 未验证：X 需要登录的帖子与浏览器 Cookie 下载；Windows 与浅色主题。

## 已知边界

- 不自动同步 X 收藏夹（X 书签没有公开免登录接口）；当前走导出文件或批量粘贴链接。
- 真实 DSH 真机验收后修正了两处样式：加载中遮罩不再盖住左上角平台 / 右下角时长徽标；长标题在详情弹窗头部单行省略。
- 一次最多导入 50 条，队列串行处理；5 分钟 1080p 视频约 135 MiB，长视频会占用较多磁盘和几十秒到两分钟的处理时间。
- 灵感库与素材 / 剪辑台分开：下载的参考片不自动进入剪辑原片库，避免把参考素材和可剪原片混在一起；详情可原帖打开、放映和复制灵感。
- 模型分析结果取决于默认模型和图片能力；如果模型只看文字，没有台词的萌宠视频只能依据标题和元数据。
- 删除只清理当前下载目录下 `灵感/` 内的文件；如果下载后改过下载目录，旧目录里的文件会保留。
