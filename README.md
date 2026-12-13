# Video Harness

DSH Desktop 的视频工作台：按关键词盯 B 站选题，读摘要，下载原片，在剪辑台重剪，最后把成片做成可直接发布的发布包。

一部**片子**（project）把四个 Tab 串成一条线：选题中心「开做这条」自动建同名 B 站监控 → 看板圈参考、加入片子 → 素材库只看本片 → 剪辑台按目标平台出 9:16 / 16:9 → 发布包给出双语标题、简介、标签、封面候选、自检和回填链接。顶部片子条一直显示当前进度和「下一步」。

界面分四个 Tab：

- **看板**：监控关键词或某个 UP 主的投稿，按播放、粉丝、互动率、时长、原创/转载等条件筛选；按实测增速、排名变化和热度分排序。
- **选题**：上半是选题中心——把 X / YouTube / TikTok / Reddit 四个免费来源的同题内容聚成热度榜，给出代表帖、可写角度、观众追问和封面墙，可按 1/2/6/12/24 小时间隔后台扫描；下半保留原能力，把看板样本和评论区需求压成带依据的选题清单，可导出成独立 HTML 报告。
- **素材**：原片与成片的本地库，下载队列、进度、失败重试和播放。
- **剪辑**：去静音、跳切、抽帧、扫光；时间轴带缩略图胶卷，拖动走 720p 代理，本机 ffmpeg 导出。
- **发布包**：双平台标题与简介、标签、4 个封面候选、原片来源与授权、改造说明、9 项发布前自检，以及发布链接回填；回填后题材标为「做过」。
- **发布工程**：一键把成片、16:9 封面、`发布素材.md` 和 `publish.json` 落到 `下载目录/发布/…`，可直接交给麦田；YouTube 段可自动填，TikTok 只出文案。

## 结构

| 路径 | 内容 |
| --- | --- |
| `packages/dsh-video-workbench/` | DSH 插件本体（server 入口、client、lib、包清单） |
| `test/` | 服务端与客户端回归测试 |
| `docs/video-workbench-*.md` | 各版本设计、根因与实测记录 |
| `docs/prototypes/video-workbench-v1/` | 三 Tab 交互原型（评审用，不接真实数据） |

## 开发

```bash
npm install
npm test
```

Node 20+。`@deepseek-ai/*` 的宿主 peer（Cordis、UI、凭据）由 DSH Desktop 在运行时提供，独立开发不安装；`.npmrc` 里的 `legacy-peer-deps` 只影响本仓库安装。

## 安装到 DSH Desktop

```bash
npm run pack:plugin
```

然后在 DSH Desktop 对话里安装生成的 tgz，并重启 Harness：

```text
install_local_workbench({ path: "/绝对路径/dsh-video-workbench-0.7.0.tgz", replace: true })
```

运行依赖：`yt-dlp`、`ffmpeg`/`ffprobe` 在 PATH 或 Homebrew 目录；可选 `whisper-cli` + ggml 模型用于无字幕视频的本地转写。

## 文档

插件能力与使用说明见 [`packages/dsh-video-workbench/README.md`](packages/dsh-video-workbench/README.md)。
