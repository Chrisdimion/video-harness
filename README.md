# Video Harness

DSH Desktop 的视频工作台：按关键词盯 B 站选题，读摘要，下载原片，在剪辑台重剪，把成片做成可直接发布的发布包；也能收藏萌宠视频，自动拆出内容与爆笑点，创作时回来找灵感。

一部**片子**（project）把五个工作区串成一条线：选题中心「开做这条」自动建同名 B 站监控 → 找原片圈参考、加入片子 → 素材库只看本片 → 剪辑台按目标平台出 9:16 / 16:9 → 发布页生成发布包并回填链接。顶部片子胶囊一直显示当前进度和「下一步」。

界面分六个工作区：

- **选题**：先决定做什么，查看 X / YouTube / TikTok / Reddit 四个免费来源的同题内容，给出代表帖、可写角度、观众追问和封面墙。
- **找原片**：监控关键词或某个 UP 主的投稿，按播放、粉丝、互动率、时长、原创/转载等条件筛选；按实测增速、排名变化和热度分排序。
- **素材**：原片与成片的本地库，下载队列、进度、失败重试和播放。
- **灵感**：粘贴 X / B 站 / 抖音 / 小红书 / YouTube 视频链接，或导入 X 收藏导出文件；通过 gallery-dl 读取本机浏览器登录态，同步 X 点赞和收藏的视频元数据，按主题关键词先筛候选，再勾选下载。下载后自动分类、描述内容、拆出带时间点的爆笑点；可按宠物、类型、标签和关键词筛选，点开即播，时间码可跳转。
- **剪辑**：去静音、跳切、抽帧、扫光；时间轴带缩略图胶卷，拖动走 720p 代理，本机 ffmpeg 导出。
- **发布**：管理待发布、剪辑中和已发布片子，打开发布包，填写标题、简介、标签、封面、原片来源与授权、改造说明，并完成 9 项发布前自检。
- **发布工程**：一键把成片、16:9 封面、`发布素材.md` 和 `publish.json` 落到 `下载目录/发布/…`，可直接交给麦田。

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
install_local_workbench({ path: "/绝对路径/dsh-video-workbench-0.13.0.tgz", replace: true })
```

运行依赖：`yt-dlp`、`ffmpeg`/`ffprobe` 在 PATH 或 Homebrew 目录；同步 X 点赞/收藏另需 `gallery-dl`，首次打开「同步 X」会自动安装并验证（macOS/Linux 优先 Homebrew，失败时回退到独立 Python 环境，Linux/Windows 可下载官方独立可执行文件），也可手动 `brew install gallery-dl`。可选 `whisper-cli` + ggml 模型用于无字幕视频的本地转写。

## 文档

插件能力与使用说明见 [`packages/dsh-video-workbench/README.md`](packages/dsh-video-workbench/README.md)。
