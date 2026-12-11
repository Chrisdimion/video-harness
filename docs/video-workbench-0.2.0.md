# 视频工作台 0.2.0

2026-12-09。定位：给自己的账号找选题，同时作为可公开安装的通用看板；B 站先做深；工作台内提供平台登录入口，支持多平台、多账号。

## GitHub 调研

2026-01 起 B 站委托律所发函，`SocialSisterYi/bilibili-API-collect` 关停、`Nemo2011/bilibili-api` 归档、`NanmiCoder/MediaCrawler` 删码、`nilaoda/BBDown` 归档。函中点名：突破登录态与访问控制、绕过风控与签名、抓番剧与付费内容、反查用户身份。本工作台的边界按这四条反向设定。

| 仓库 | 许可证 | 能力 | 本版借鉴 |
| --- | --- | --- | --- |
| `XZXZZX-Ai/bilibili-mcp` | Apache-2.0 | 扫码登录、字幕、cookie 校验 | 扫码流程、nav 校验、AI 字幕串台判定（其 issue #80） |
| `DavinciEvans/bilibili-subtitle-download-skill` | MIT | 字幕下载 | `player/wbi/v2` 取字幕列表、优先人工字幕 |
| `yutto-dev/yutto` | GPL | 下载器 | 只参考协议行为，未拷贝代码 |
| `adoresever/bilibili-mcp` | MIT | 热门、排行、发布、评论 | 只参考只读工具的划分；发布与评论不做 |
| `BACNext` | MIT | OpenAPI 文档 | 接口字段核对 |
| `Jannchie/BiliOB` | MIT | 播放快照与时间序列 | 快照与增速口径 |
| `slaavass/youtube-outlier-finder` | MIT | UP 主级爆款判定 | 「播放/粉丝」倍数与 UP 主视图 |
| `theograe/open-outlier` | MIT | Outlier 看板 | 产品形态 |
| `SolitudeZY/OpinionLens` | MIT | 多平台账号卡片 | 账号对话框的分区结构 |

多平台阶段备选：`Douyin_TikTok_Download_API`（Apache）、`XHS-Downloader`（GPL）、`f2`（Apache）、`lux`（MIT）、`yt-dlp`（Unlicense）。原则：GPL 只参考思路，MIT/Apache 可借鉴代码并保留声明。

## 用户可见

- 工具栏账号按钮：显示当前账号头像与昵称，未登录显示「登录」。
- 账号对话框按 B 站、抖音、小红书分区；B 站可扫码添加、设为当前、检测、移除；抖音、小红书标「暂未支持」。
- 卡片显示「播放/粉丝」倍数、实测或平均增速、24 小时增量；摘要前标注依据是「字幕」还是「元数据」。
- 看板默认按增速排序；高频标签可点选「只看 / 排除」；「视频 / UP 主」切换，UP 主视图按命中次数排序。
- 监控项的标签条件支持「任一 / 全部」。
- 接口要求验证时显示提示条与登录入口，不自动绕过。
- 修复 0.1.1 点「设置」整页崩溃（向 Settings 传错了数据）。

## 技术决策

- **账号**：B 站网页扫码登录。服务端限速轮询（同一登录两次请求至少间隔 1.5 秒）、二维码 180 秒过期、最多 3 个待完成登录。登录后只保留 `SESSDATA`、`bili_jct`、`DedeUserID`、`DedeUserID__ckMd5`、`sid`，用 nav 接口确认 mid。
- **存储**：全部账号放在 DSH 凭据记录 `dsh-video-workbench/accounts` 中（`$DSH_HOME/.credentials.yaml`）；状态接口与前端只拿到不含 cookie 的公开字段；日志不输出 cookie。
- **身份选择**：有当前账号时用账号 cookie + buvid；nav 显示失效时把账号标记为过期并退回访客。遇到 `v_voucher` 直接返回 `BILIBILI_VERIFY`。搜索页回退默认关闭，只在访客身份且用户在设置里打开时使用；已登录账号永远不读搜索页。
- **字幕**：`/x/player/wbi/v2` 取字幕列表，只接受 `aisubtitle.hdslb.com` 与 `subtitle.bilibili.com`；AI 字幕若末句时间超出视频时长 5 秒以上，或 `ai-zh` 汉字占比低于 10%，视为串台丢弃；正文截断到 6000 字。拿不到时记录原因：`LOGIN_REQUIRED`、`NO_SUBTITLE`、`SUBTITLE_MISMATCH`。
- **摘要**：有字幕时以字幕为主要依据，元数据和热评辅助；`basis` 记为 `subtitle` 或 `metadata`，有热评时追加 `+comments`。
- **增速**：每次扫描写一次快照，每条视频最多 48 个；10 分钟内重扫只替换最后一个点，首个锚点保留。两个快照间隔 30 分钟以上算「实测」，否则用发布以来的平均；快照跨度满 20 小时才给 24 小时增量。
- **下载**：账号 cookie 写成 Netscape 格式临时文件（目录 `vwb-cookies-*`，权限 0600），通过 `--cookies` 交给 yt-dlp，结束即删除；启动时清理超过 6 小时的残留。下载记录标注身份：账号、浏览器或访客。
- **二维码**：内置 `qrcode-generator` 2.0.4（MIT，原样未改，见 `lib/vendor/NOTICE.md`），输出白底黑码 GIF，深色主题下也能扫；本地安装不需要访问 npm。

## 边界

- 遇到验证码或风控验证就停，不做签名破解、不模拟滑块。
- 不抓番剧、付费、会员专享内容；下载只针对用户逐条选中的视频，不做批量整站下载。
- 不搬运重发、不自动发布、不评论点赞、不反查用户身份。
- 账号只用于读取用户本人登录后可见的数据。

## 已验证

| 检查 | 证据 |
| --- | --- |
| 单元与接口测试 | `video-workbench-server` + `video-workbench-client` 共 71 项通过 |
| 真实访客搜索 | 「AI短片」，接口正常返回、无 voucher：20 条，命中 16 条，5.8 秒 |
| 真实字幕（访客） | 返回 `NO_SUBTITLE`，与「字幕需要登录」一致 |
| 真实二维码 | 生成成功、图片可读；轮询返回等待扫码 |

## 未验证

- 真实扫码登录完成、登录后搜索、登录后字幕与带账号下载：需要用户用 B 站 App 扫码。
- 实测增速：需要同一监控间隔 30 分钟以上的两次扫描。
- 真实模型生成字幕摘要。
- 深/浅主题与窄窗口的视觉验收；Windows。

## 下一步

1. 0.3：无字幕时只下音频，交给语音识别转写；关键帧抽取；收藏、忽略、拉黑 UP 主。
2. 0.4：给 Agent 提供查询看板的工具；接入视频拆解与第二大脑；导出 CSV/Markdown。
3. 0.5：多平台，先做「粘贴链接 → 解析 → 下载」，再评估抖音、小红书的搜索。
