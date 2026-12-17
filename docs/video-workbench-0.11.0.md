# 视频工作台 0.11.0：X 点赞与收藏同步（gallery-dl）

在「灵感」里加入免费的 X 来源：用本机浏览器的 X 登录态读取点赞或收藏，只拉视频元数据，先按主题筛候选，再挑视频进入现有下载、转写、关键帧和爆笑点拆解流程。

## 方案

X 官方 API 需要开发者账号并按量付费，因此这一版采用 `gallery-dl` 的浏览器 Cookie 方案：

- 免费，不需要 X Developer 账号、Client ID 或 API Credits；
- 复用设置页已有的浏览器选项（Chrome / Edge / Safari / Firefox）；
- 不保存 X 密码或访问令牌，工作台只在本地读取 Cookie 给 gallery-dl 使用；
- 只做元数据同步（`--simulate --dump-json`），不会把整批点赞/收藏直接下载到磁盘。

这不是 X 官方接口。X 改版后需要更新 gallery-dl；受 X 限流和账号风控影响，应保持低频、由用户手动触发。

## 交互

「灵感」页头新增 **同步 X**：

1. 选择来源：**点赞**（需要填 `@X 用户名`）或 **收藏**（直接读取当前浏览器登录账号的书签）；
2. 填主题，默认 `萌宠`，留空则显示全部视频；
3. 选同步数量：50 / 100 / 200 / 500 条；
4. 点「开始同步」后，按钮显示已等待秒数（`同步中… 7s`），旁边出现「取消同步」，并每 1.5 秒刷新；
5. 完成后展示候选卡片：封面、时长、文案、作者、播放/点赞、标签和主题匹配项；
6. 候选默认只看「匹配主题」，可切「全部视频」并按文案、作者或标签搜索；
7. 勾选最多 50 条后点「拆解所选」：移入现有「灵感」队列，依次下载、ASR、抽 6 帧、交给默认模型拆解；也可「移除所选」只移出候选列表。

## 采集与解析

### gallery-dl 参数

同步调用：

```text
gallery-dl --simulate --dump-json
  --cookies-from-browser <browser>
  --option extractor.twitter.previews=true
  --option extractor.twitter.videos=true
  --option extractor.twitter.retweets=false
  --option extractor.twitter.articles=false
  --option extractor.twitter.showreplies=false
  --option extractor.twitter.showmore=false
  --post-range 1-<limit>
  --sleep-request 1
  --sleep-429 30
  --http-timeout 30
  <https://x.com/<handle>/likes | https://x.com/i/bookmarks>
```

`--post-range` 限制帖子数，`--sleep-request` 和 `--sleep-429` 降低请求频率。点赞接口不提供“何时点赞”，因此仅按帖子发布时间与首次同步发现时间整理。

关闭 X 长文（Article）解析是一个实测得出的关键优化：gallery-dl 默认会对每条带 `article` 的帖子再请求一次 `TweetDetail`，100 条点赞里出现 18 次额外请求；叠加 `--sleep-request 1` 后整次同步被拖到约 39 秒，且这些帖子里原本带视频的 8 条被漏掉。关闭 `articles`、`showreplies`、`showmore` 后，同一份 100 条点赞只剩 4 次 `Likes` 分页请求，耗时降到约 9 秒，视频数从 60 增加到 68，没有数据损失。

### 候选形状

`state.xSync`：

```jsonc
{
  "handle": "catdaily",
  "theme": "萌宠",
  "last": {
    "likes": { "at": 0, "fetched": 10, "videos": 9, "added": 9, "skipped": 0, "error": null, "message": null, "cancelled": false },
    "bookmarks": null
  },
  "candidates": [
    {
      "id": "2133500857044087041",
      "url": "https://x.com/i/status/2133500857044087041",
      "source": "likes",
      "text": "…",
      "author": "猫猫日常",
      "authorHandle": "catdaily",
      "authorDescription": "…",
      "publishedAt": 1765000000000,
      "duration": 35.06,
      "width": 1080,
      "height": 1920,
      "thumbnail": "https://pbs.twimg.com/…",
      "mediaCount": 1,
      "metrics": { "play": 680, "like": 20, "repost": 2, "reply": 0 },
      "tags": ["橘猫"],
      "sensitive": false,
      "theme": "萌宠",
      "themeMatched": true,
      "themeTerms": ["cat"],
      "addedAt": 1765000000000
    }
  ],
  "seen": { "likes": ["…"], "bookmarks": [] }
}
```

- 只保留包含 video / animated_gif 的帖子；照片帖和纯文字帖不计入候选。
- 缺字段一律保留为 `null`，不写成 `0`；缩略图只接受 `https://pbs.twimg.com/`。
- gallery-dl 的 JSON 中 tweet ID 可能超出 JS 安全整数范围，解析前会把 `tweet_id` 等字段的大整数转成字符串，避免末位精度丢失。
- 候选上限 300 条，每个来源的已读 ID 上限 1500 条；同一 tweet 不会重复加入。

### 主题匹配

- 主题为空：所有视频匹配。
- 默认 `萌宠`：扩展中英文宠物词，如 猫、猫咪、橘猫、狗、狗狗、柯基、cat、kitten、dog、puppy、pet 等。
- 自定义主题：按逗号/空格拆分，并保留内置的猫、狗、宠物、搞笑同义词扩展。
- 匹配范围：帖子文案、Hashtag、作者简介；英文短词使用词边界，避免 `cat` 命中 `education`。
- X 标记为敏感（`possibly_sensitive` / `sensitive_flags`）的视频仍保留在「全部视频」并标「敏感」，但不会自动进入主题匹配，避免把成人内容误判成萌宠。
- 同步阶段**不做视觉主题判断**；候选卡片展示封面缩略图供快速视觉确认，完整画面分类在下载拆解时完成。

## 路由与错误

- `GET /x/sync`：返回 `{ handle, theme, last, browser, available, running, candidates, counts, limits }`
- `POST /x/sync/start` `{ source, handle?, theme?, limit }`：启动后台同步；同一时间只允许一个任务
- `POST /x/sync/cancel`：取消当前同步
- `POST /x/import` `{ ids }`：最多 50 条；调用现有 `inspirations.add`，成功后从候选中移除
- `POST /x/dismiss` `{ ids }`：只移除候选，不加入灵感库

错误码：

- `GALLERYDL_MISSING`：没找到 gallery-dl；
- `X_BROWSER_REQUIRED`：设置里没有选择已登录 X 的浏览器；
- `X_HANDLE_INVALID` / `X_SOURCE_INVALID` / `X_LIMIT_INVALID`：输入校验；
- `X_AUTH_REQUIRED`：浏览器里的 X 登录态失效；
- `X_RATE_LIMITED`：X 限流；
- `X_SYNC_TIMEOUT` / `X_SYNC_TOO_LARGE` / `X_SYNC_CANCELLED`：超时、输出过大、用户取消；
- `X_TIMELINE_UNAVAILABLE`：gallery-dl 返回 `AbortExtraction`（如点赞隐藏、账号不可读或接口变化）；
- `X_PARSE_FAILED`：gallery-dl 输出无法解析。

同步失败不会删除旧候选；上一次成功状态保留在 `last`，错误显示在弹窗里。

## 兼容与边界

- 旧 `state.json` 没有 `xSync` 时读取默认空结构；损坏字段会被裁剪，不影响旧监控、素材、灵感数据。
- 复用现有浏览器 Cookie 设置；一个浏览器只读取默认配置，未实现多 Chrome Profile 选择。
- 当前 gallery-dl 不提供书签文件夹提取，只同步整个收藏列表。
- 依赖本机 Python/gallery-dl 环境；不存在时弹窗提示安装（macOS：`brew install gallery-dl`），可点「重新检查」。
- X 账号的点赞是否公开、收藏是否为空、帖子是否已删除都会影响结果；受保护或需要登录的视频下载仍依赖 yt-dlp 的浏览器 Cookie。

## 候选列表滚动修复

此前 59 条候选中只能看到前几行、切「全部视频」无法继续向下查看，原因有两处：

- 弹窗用了视口高度，而内部 flex/grid 子级缺少严格的 `flex: 1 1 0; min-height: 0` 高度链，网格被压缩而不是形成独立的滚动区域；
- 每张候选卡片叠加两层 `backdrop-filter`，在几十张卡片同时滚动时容易触发 Chromium 合成异常，滚动后只剩空白横条。

修复：

- `.vw-dialog.vw-xsync-dialog` 改为 `height: min(760px, 100%)`、`max-height: 100%`，以弹窗内容盒为高度上限；
- `.vw-xsync` → `.vw-xsync-listwrap` → `.vw-xsync-list` 补齐完整的高度链，`.vw-xsync-list` 成为唯一滚动容器（`overflow-x: hidden; overflow-y: auto`），控制区和底部操作栏固定在滚动区之外；
- 卡片上的 `backdrop-filter` 改为实色/半透明背景，保留深色与浅色主题对比；
- 窄窗口下保留两列/单列断点与紧凑间距。

## X 请求策略与前端性能

### 请求是串行的

- 一次同步只启动一个 gallery-dl 进程；TwitterExtractor 的 `async_mode` 为关闭状态，所有请求在单线程中依次发出，并用统一的 `--sleep-request 1` 间隔节流。
- 实测 100 条点赞共 5 次请求：1 次 `UserByScreenName` + 4 次 `Likes` 分页，请求之间各等待约 1 秒；没有并发抓取，也没有逐条详情请求。
- 后端同一时间只允许一个 X 同步任务，重复启动返回 `409 X_SYNC_RUNNING`；取消会终止子进程。
- 遇到 429 时 gallery-dl 按 `--sleep-429 30` 退避，单次同步总超时 5 分钟；限流、登录失效、超时分别返回明确错误码。
- 同步期间前端每 1.5 秒轮询的是本地 `GET /x/sync`，只读本地状态，**不会向 X 发起任何请求**。

### 前端懒加载与防卡顿

- 候选列表每批渲染 40 条：无论总数多少，首屏最多挂载 40 张卡片；滚动到距底部约 240px 时自动追加下一批 40 条，并提供「加载更多（还有 N 条）」按钮作为键盘/无滚轮兜底。
- 切换筛选、搜索词或同步完成后，列表回到顶部并重置为第一批，新同步到的视频会出现在最前面。
- 轮询响应会用字段指纹比对当前视图（运行状态、上次同步时间、候选数量与首尾 ID 等），没有变化时不调用 `setView`，避免同步等待期间每 1.5 秒重渲染整张列表。
- 封面图片使用 `loading="lazy"` 和 `decoding="async"`，减少首屏解码与内存占用；候选卡片用 `React.memo` 包裹，勾选单条时只重渲染状态变化的卡片。
- 候选总量上限 300 条，最多分 8 批；「全选」仍按当前筛选结果工作，并保持一次最多 50 条的限制。

## 验证

- `npx vitest run`：11 个测试文件、437 项通过（基线 413，新增 24 项）。
  - 新增 `test/video-workbench-xsync.test.mjs` 18 项：handle 规范化、主题词边界、大整数 tweet ID 解析、视频/预览/多视频分组、缺失指标为 null、输出错误条目、敏感内容不自动匹配主题、参数构造、旧状态兼容、浏览器/工具/输入校验、点赞同步与去重、收藏同步、移除候选、登录与限流错误、取消、超时、主题重算、路由导入灵感完整链路。
  - 客户端新增 5 项：打卡弹窗并启动同步/轮询、运行中显示 `aria-busy` 与等待秒数、主题筛选与移除/导入、未选浏览器引导设置与收藏不带 handle、缺 gallery-dl 提示与重新检查。
  - 客户端新增 1 项候选列表回归：36 / 59 / 300 条时所有卡片都渲染在同一个滚动容器内，控制区与底部操作栏在滚动区外，并可断言滚动范围；另断言弹窗高度链、滚动样式与卡片去 `backdrop-filter`。
  - 候选列表懒加载回归：36 / 59 / 300 条首屏最多渲染 40 条，超过时显示「加载更多（还有 N 条）」，点击与滚动事件都会按 40 条递增；图片断言 `loading="lazy"` 与 `decoding="async"`。
  - 既有工具定位测试更新为同时检查 gallery-dl。
- 真实环境（macOS，gallery-dl 1.32.22，Chrome 已登录 X）：
  - 从 Chrome 成功读取 X 登录态并调用点赞列表；通过工作台真实同步 50 条，解析出 37 个视频候选，其中 9 条在排除敏感内容后匹配萌宠主题；
  - 候选均带封面、时长、播放/点赞/转发/回复，真实数据进入 `state.xSync.candidates` 并给出正确计数；
  - 收藏列表返回空数组（当前账号无可见书签），不误报为错误；
  - 对不可读的点赞列表（`AbortExtraction`）会返回明确错误，不会显示为“0 条视频”。
  - 真实界面验收：启动同步、运行中禁用表单 / 显示取消、候选双列卡片、封面、匹配徽标、计数、主题 / 全部切换和勾选均正常；主题筛选发现一条敏感内容被“狗”字误命中，加上 `sensitive` 标记后重新同步，匹配数从 10 降到 9，敏感项不再进入“匹配主题”。
  - 端到端验收：从候选勾选 1 条猫视频并点「拆解所选」，成功进入现有灵感队列；真实 `yt-dlp` 下载 35.1 秒视频，完成本地 ASR、抽帧和默认模型拆解，产出 `pet=猫`、`genre=拟人剧情`、6 个标签、内容描述和 4 条带时间码爆笑点，依据 `meta+asr+frames`。
  - 滚动修复验收：
    - 无头 Chrome 59 张卡片：`1280×800` 下列表 `clientHeight 400 / scrollHeight 3101 / maxScroll 2701`，可滚到 `scrollTop 2701`；`900×600` 下 `clientHeight 245 / maxScroll 2856`，可滚到底；旧 CSS 同环境 `maxScroll` 为 0 与 51，复现了无法滚动。
    - DSH Desktop 真机：打开「同步 X」切「全部视频」（59 条），鼠标滚轮可从第 1 条滚到第 59 条，封面、标题、标签均正常渲染，无空白横条；59 条和 67 条两次验收均能到达列表底部，顶部/底部操作区保持固定。
    - 懒加载验收：测试确认 36 / 59 / 300 条首屏最多挂载 40 条；DSH Desktop 真机 67 条候选向下滚动到约第 20 行时自动追加剩余 27 条（无需点击按钮），继续滚动可到达第 67 条，底部不再显示「加载更多」；封面图片按 `loading="lazy"` / `decoding="async"` 加载，滚动过程无空白行。
  - 同步耗时与进度验收：
    - gallery-dl 1.32.22 真实点赞 100 条：修复前 39.4 秒（18 次 `TweetDetail` + 3 次 `Likes`），修复后 8.8 秒（0 次 `TweetDetail` + 4 次 `Likes`），`fetched=100`、`videos=68`（修复前 60）。
    - DSH Desktop 真机启动 100 条同步：界面实时显示「同步中… 7s」与「取消同步」，约 8 秒完成，提示「上次同步 · 12/17 20:44 · 68 条视频 · 新增 8 条」，候选从 59 增至 67 条，8 条此前被长文逻辑漏掉的视频全部回归并正常显示。
- 未验证：Windows、浅色主题、受保护账号视频、多 Chrome Profile、书签文件夹。
