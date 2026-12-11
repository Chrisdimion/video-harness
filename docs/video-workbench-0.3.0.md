# 视频工作台 0.3.0

2026-12-10。自动重剪辑：把已下载的视频在本机 ffmpeg 上重做一遍，四种效果可叠加。不做云端转码，不上传素材，不新增依赖。

## 能力

| 效果 | 参数 | 行为 |
| --- | --- | --- |
| 去静音 `clean` | threshold 20–60 dB（默认 35）、minSilence 0.1–3s（0.4）、padding 0–0.5s（0.12） | `silencedetect` 找出静音段，反推保留区间；切点在静音里各留 padding，避免拼接爆音 |
| 跳切 `jump` | every 1–10s（3）、drop 0.2–2s（0.6） | 每 every 秒丢掉 drop 秒，`select` + `setpts` 直接重排时间轴 |
| 抽帧 `decimate` | fps 5–30（12） | 降帧不降时长，`fps` 滤镜 + 音频直通 |
| 扫光 `sweep` | period 2–12s（4）、intensity 0.1–1（0.55）、slope 0–2（0.78）、warmth 0–1（0.85） | 预烤 3 秒循环光带按参数哈希缓存，渲染时 `stream_loop` + `blend=screen` 叠加 |

约束：`clean` 与 `jump` 互斥（都改时间轴，叠加等于互相踩），同类效果只能一次，总效果数 1–4。只接受 `downloadId`，不接受任意路径。

## 接口

- `POST /renders` `{ downloadId, effects }` → 入队并返回最新列表
- `GET /renders` → `{ renders }`，新→旧
- `POST /renders/action` `{ id, action }`；`action: 'clear'` 不带 id
- `/state` 同时返回顶层 `renders` 与 `state.renders`

成片落在 `<下载目录>/剪辑/<原名>-<效果摘要>-<8位id>.mp4`，`-n` 不覆盖，重名追加 `-2` 起。扫光缓存落在 `$DSH_HOME/video-workbench/cache/sweep-<sha1前12位>.mp4`。

## 管线

`probe →（clean：silencedetect）→ select 裁剪 → fps → blend 扫光 → yuv420p → libx264 veryfast crf20 + faststart`。

音频：时间轴被改过就 `aselect` 同步重排并转 AAC 192k；没改就 `copy`。入口统一 `scale=trunc(iw/2)*2:trunc(ih/2)*2`，奇数分辨率不会让 libx264 报错。

进度：clean 的静音检测占 0–10%，渲染占 10–100%；`speed=` 写进条目的 `message`。

## 两个必须记住的坑

- `blend=screen` 在 yuv 空间会把色度也 screen 掉，成片发灰。两边先 `format=gbrp`，混合后再回 `yuv420p`。实测同帧色条：YAVG 128.1→138.4、SATAVG 126.4→123.3，色度基本无损。
- 逐帧 `geq` 烤光带太慢（60s/1080p 要 35s）。改成烤一次 3 秒循环再 `stream_loop`，60s/1080p 全链 12.5s（4.79x 实时）。

## 修复的竞态

取消后立刻重试，旧 ffmpeg 的退出回调会把新一次尝试写成 failed（真实 ffmpeg 复现：`message: "The light band could not be prepared."`）。现在每次 `start` 递增 `attempt`，`fail` / `stopped` / 完成写入都校验 attempt 归属；取消会顺带删掉本次的半成品，重试会先杀掉仍在退出的旧进程。修复后同一脚本 40.8x 完成。

## 已验证

| 检查 | 证据 |
| --- | --- |
| 单测与接口 | `video-workbench-server` 80 项 + `video-workbench-client` 22 项，共 102 项通过 |
| 真机端到端 | 用真实 `lib/renders.js` + 系统 ffmpeg，对样片跑 5 条：sweep 60s/1080p 保持 60.000s 与音轨；decimate 12fps 保持 6.000s；clean 3.7s→2.748s；jump 6s→4.807s；decimate+sweep 6.000s/15fps |
| 边界 | 无音轨 641×357 源：jump 4s→3.040s、sweep+10fps 4.000s，输出 640×356，均成功 |
| 队列 | 取消→立即重试→done；clear 只清 finished；扫光缓存按参数复用，不重复预烤 |
| 预烤耗时 | 1.55s，输出 90 帧 / 32KB / 480×270 |
| 语法 | `node --check` 于 `index.js`、`lib/renders.js`、`client.js` 通过 |
| 安装 | 文件替换进 DSH Desktop 的 0.2.1 generation 槽位，旧版本整包备份在 `.generations/trash/` |

## 未验证

- 重启后的界面人工确认（弹窗、剪辑列表、进度条在真实主题下的观感）。
- 4K、HDR、可变帧率源；长视频（>30 分钟）的进度粒度和内存占用。
- Windows / Linux 的 reveal 分支只做了参数拼装，未在真机执行。
