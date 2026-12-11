# 视频工作台 0.5.0：内容总结

2026-12-10。目标：没有字幕时也能按台词总结，长视频不丢后半段，看点带时间戳，热评只当观众反应用。

## 取材链路

一条总结按顺序取材，任何一步失败都只降级，不中断：

| 步骤 | 来源 | 条件 | 失败时 |
| --- | --- | --- | --- |
| 1 分 P | `x/web-interface/view` | 总是 | 跳过，字幕仍单独尝试 |
| 2 字幕 | `x/player/wbi/v2` → 字幕 JSON | 总是；人工中文优先，AI 字幕做串台校验 | 记 `missing`：`LOGIN_REQUIRED` / `NO_SUBTITLE` / `SUBTITLE_MISMATCH` / `SUBTITLE_FAILED` |
| 3 本地转写 | `ffmpeg` 抽 16 kHz 单声道 → `whisper-cli -l zh -oj` | **仅字幕缺失**，且 `state.downloads` 里有 `status: 'done'`、文件仍在的原片 | 记 `asr.reason`，退回元数据 |
| 4 官方 AI 总结 | `x/web-interface/view/conclusion/get`（WBI，`bvid`+`cid`+`up_mid`） | **仅当前会话是登录账号** | 静默跳过 |
| 5 热评 | `x/v2/reply/wbi/main`，`mode: 3` | 总是 | 静默跳过，依据里没有 `+comments` |
| 6 关键帧 | `ffmpeg` 场景检测 + 定点截帧 | 有本地原片，且宿主准备好的模型路由 `inputModalities` 含 `image`、有附件服务 | 记 `frames.reason`；图片请求被拒时改纯文本重试一次 |
| 7 模型 | DSH 默认模型 | 必需 | 任务失败，可重试 |

总结从不触发下载。没有本地文件时 `asr: { status: 'skipped', reason: 'NO_LOCAL_FILE' }`，详情的依据提示写「下载后可转写台词」。

### 本地转写

- `whisper-cli` 按 `toolDirectories` 查找（Homebrew、`/usr/local/bin`、PATH），也认 `whisper-cpp`。
- 模型路径按顺序：插件配置 `whisperModel` → 环境变量 `DSH_WHISPER_MODEL` → `~/.cache/whisper`、`~/.cache/whisper.cpp`、`/opt/homebrew/share/whisper-cpp`、`/usr/local/share/whisper-cpp` 下的 `ggml-large-v3-turbo-q5_0.bin`、`ggml-large-v3-turbo.bin`、`…-q8_0`、`ggml-large-v3.bin`、`medium`、`small`、`base`。都找不到就是 `ASR_UNAVAILABLE`，左栏底部显示「语音转写未就绪」。
- 带 `--prompt '以下是普通话的句子，使用简体中文。'`，输出简体并带标点。
- 去掉 whisper 在静音段常见的幻觉句（「字幕由 Amara.org 社区提供」「请不吝点赞订阅」「谢谢观看」等）和连续重复句。
- 超时 `min(15 分钟, 60 秒 + 时长 × 0.5 秒)`，单独计时；超时、取消都会 `SIGTERM` 子进程。临时目录 `vwb-asr-*` 用完即删。
- 错误码：`ASR_UNAVAILABLE`、`ASR_TIMEOUT`、`ASR_EMPTY`（没识别到台词，常见于纯音乐）、`ASR_FAILED`。

### 分段总结（MapReduce）

- 台词（字幕或转写）先合成带 `[mm:ss]` 的块：相邻句 10 秒内、合计不足 90 字的并为一块。
- 全文 ≤ 6000 字：一次调用，和旧版同一上限，但不再截断。
- 超过 6000 字：按 60–90 秒或 800–1200 字切段（先到哪个算哪个；满 800 字且满 60 秒、或满 1200 字、或满 90 秒即收段）；超过 16 段就把相邻段合并，保证段数 ≤ 16、一句不丢。每段并发 2 路单独总结（`SEGMENT_SYSTEM`），再把各段摘要和要点交给一次主调用合并。
- 取舍：短片不做 MapReduce，是因为整段台词一次给模型比切碎再合更准、也少 2–3 次调用。

### 官方 AI 总结

- 访客请求实测返回 `{"code":-101,"message":"账号未登录"}`，所以只在登录账号会话里请求。
- 字段结构没有用登录态实测（本机工作台尚未登录账号）。解析依据三个独立开源实现的一致结构：[BiliPai](https://github.com/jay3-yy/BiliPai) 的 `AiSummaryResponse.kt`、[OpenCLI](https://github.com/jackwener/OpenCLI) 的 `clis/bilibili/summary.js`、[dsh-bili-humanism](https://github.com/InariNGT-Ofiicial/dsh-bili-humanism) 的 `lib/reader.mjs`：
  - `data.code`：0 有结果，1 无结果，-1 不支持
  - `data.model_result`：对象，或 JSON 字符串
  - `summary`；`outline[].title`、`outline[].timestamp`（秒）、`outline[].part_outline[].{timestamp, content}`
- `parseConclusion` 只取能校验的字段（最多 8 节 × 4 条），其余一律丢弃；结构不符返回 `null`。
- 用途：作为 `content.official` 交叉参考；详情侧栏折叠显示「B 站 AI 总结」。模型失败时不拿它冒充总结。

### 热评

- 一级热评最多 10 条，每条带最多 2 条高赞回复（取一级评论自带的预览回复，按点赞排序，不额外请求），正文和回复都限 160 字，去掉「回复 @某人 :」前缀。
- 实测访客只拿到 3 条一级评论，且不严格按热度排列，所以本地再按点赞排序；登录后可到 8–10 条。
- 提示词把资料分成两层：
  - `content`：标题、简介、标签、数据、`transcript` / `segments`、`official`、关键帧
  - `audience.hotComments`：观众反应
- 系统提示写明：热评不能当作视频内容的依据；与 transcript 冲突时以 transcript 为准；`summary` 只写 content 的事实，不写热评；`angle` 主要结合 audience；`points` 可以提炼观众反应，但要写明是观众的反应。

### 关键帧

- 先看宿主 `prepareCall` 返回的 `inputModalities`。用户的默认模型 `magpie / group/grok` 在 `cordis.patch.yml` 里声明 `input: [text, image]`；直连本机 Magpie 实测能正确描述截帧（人物、试卷「10/100」、字幕文字），用时 9.4 秒。
- 时长 ≤ 10 分钟时用 `select='gt(scene,0.3)'` 做场景检测（320 宽解码）；更长的视频跳过检测，直接等距取帧。把视频等分 4 份，每份取得分最高的切点后 0.4 秒；没有切点就取这一份的中点。截 512 宽 JPEG，每张不超过 400 KB。
- 帧通过 `ctx.attachments.saveImages` 存进宿主附件库，以 `{ type: 'image', attachment }` 跟在 JSON 后面，每张前面标 `关键帧 mm:ss`。宿主 pi-ai 适配器从附件库读出图片发给模型；文本模型由宿主自动改成文字占位。
- 有关键帧时，输出多一个可选字段 `visual`（可借鉴的画面或视觉手法），详情侧栏显示为「画面」。

## 输出与记录

`summary`、`points`、`angle` 结构不变。`points` 最多 3 条（有分段时 5 条），有时间依据时以 `mm:ss ` 开头，详情里渲染成时间标签。另有可选字段 `visual`。

`video.summary` 新增以下字段，方便排查：

| 字段 | 含义 |
| --- | --- |
| `basis` | 主来源加附加来源，例如 `subtitle+official+comments`、`asr+frames+comments`、`metadata` |
| `missing` | 没用上字幕的原因 |
| `asr` | `{ status: done/skipped/failed, reason?, model?, ms? }` |
| `segments` | MapReduce 的段数 |
| `official` | 解析后的官方总结 |
| `frames` | `{ status, count?, scenes?, at?, reason? }` |
| `comments` | 用了几条热评 |
| `elapsedMs` | 总耗时 |

任务状态多一个 `stage` 字段（`reading` / `asr` / `model`），转写阶段卡片按钮显示「正在转写…」。

## 推理档

`summaryReasoningEffort(model)`：

1. 模型没有推理档（无 `reasoning.efforts`，或只有 `off` / `none`）：不传 `reasoningEffort`，保持原样。
2. 有 `medium` 就用 `medium`。
3. 没有 `medium`，按 `high` → `low` 顺序退让。
4. 三者都没有（例如只有 `xhigh` / `max`，或只有 `minimal`）：取离 `medium` 最近的一档，距离相同取较低的。

取舍：旧版固定取最低档，分析类任务偏弱。用户的默认模型 `group/grok` 只有 `high` / `xhigh`，所以会用 `high`。实测样片主调用 74 秒，其中 5,079 个推理 token。因此单次模型调用的超时从 120 秒放宽到 180 秒，整条任务的兜底超时是 25 分钟。

## 队列

沿用原有语义：一次只跑一条，失败的可以再次请求。新增取消，`DELETE /summaries` 带 `{ bvids }` 即可：排队中的直接移除，运行中的中止，同时杀掉子进程。转写、单次模型调用、抽帧各有独立超时，父任务取消优先于阶段超时。

## 验证

单测：服务端 107、客户端 52，全部通过（`npx vitest run test/video-workbench-server.test.mjs test/video-workbench-client.test.mjs`）。0.5.0 新增覆盖：

- 推理档的选择与退让
- `mm:ss` 格式与台词合块
- 分段：按时长、按字数切段，超量合并，末段不丢
- `parseSummary`：带时间戳的看点、对象形式的看点、`visual`
- 提示词中「内容 / 观众反应」分层，热评不进入 content
- 热评：正常、空、回复为空、超长截断、回复前缀去除
- 官方总结：对象、字符串、无结果、坏 JSON；访客不请求，登录后请求并纳入
- 转写触发规则：
  - 字幕缺失时转写
  - 有字幕时绝不转写
  - 没有本地文件，或文件已删除，不转写，也不下载
  - 转写超时、不可用、没识别到台词，均退回元数据
- MapReduce：段数、末段时间、主调用输入
- 热评接口报错时静默跳过
- 取消
- 关键帧：只发给图片路由，文本模型跳过，图片被拒后纯文本重试
- 阶段超时与父任务取消的优先级
- `transcribeFile`：真实参数、whisper JSON 解析、幻觉过滤、临时目录清理、中止时杀进程
- 场景切点解析与取帧时间点
- 客户端：依据标签与提示、时间标签、画面、官方总结折叠、「正在转写…」、「语音转写未就绪」

真实数据：用 e2e 服务加载仓库代码，状态用副本，模型直连本机 Magpie `group/grok`，附件库是内存实现。

| 样本 | 链路 | 耗时 | 结果 |
| --- | --- | --- | --- |
| BV1MYkCzZE7E（0:38，访客） | 字幕 `LOGIN_REQUIRED` → whisper 转写 → 场景检测 7 个切点、取 4 帧 → 3 条热评 → 一次主调用（high） | 共 81 秒：转写 4.3 秒，主调用 73.8 秒 | 依据 `asr+frames+comments`；摘要准确复述初中高分、高中低分的反差；3 条看点带 `00:00` / `00:09` / `00:24`；`visual` 描述了校服、红分试卷、大字报标题；`angle` 用到了热评里的「一路垫底」梗，`summary` 没混入热评 |
| 合成长台词（15,422 字、约 51 分钟、16 段，取自本仓库文档） | MapReduce：16 次分段调用 + 1 次主调用 | 185 秒 | 5 条看点覆盖 00:30 到 46:07，末段内容进入了最终结果 |

详情侧栏截图检查：依据显示「语音转写 + 画面」，悬停提示「登录后可读字幕 · 已用本地语音转写」，无横向溢出，无页面报错。

## 未验证

- 官方 AI 总结在登录态下的真实返回：本机工作台尚未登录 B 站账号。代码只在登录后请求，解析失败返回 `null`，不影响主流程。
- 登录后热评能否达到 8–10 条：访客实测只有 3 条。
- 宿主真实 pi-ai 适配器读附件库发图：e2e 用的是模拟附件库，直连 Magpie 的图片请求已验证。重启后在 DSH 里点一次已下载视频的「总结内容」，就能确认这一步。
- 超过 1 小时的真实视频转写耗时，以及 HEVC / HDR 原片。
