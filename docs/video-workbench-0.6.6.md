# 视频工作台 0.6.6

修复剪辑预览「拖动播放头或入/出点，松手后不起播、停在原地」，并补齐裁剪窗口的片尾循环。

## 症状

- 暂停状态拖动播放头，松手后停在落点不播放；播放中拖动后同样可能停住。
- 拖动入点、出点后无法从新窗口起点起播。
- 个别情况下标题里的时间在 1.5 秒后跳回 0:00。

## 根因

### 1. `dsh-app://` 协议无法随机 seek（主因）

CDP 实测：预览 `<video>` 直接使用 `dsh-app://` 媒体 URL 时，该协议能正确响应首个 Range 请求（206 + `content-range`），但 seek 后 Chromium 不再发出新的 Range 请求。`currentTime` 写入后立即读回 0，`seeked` 事件却照常触发。

隔离实验：

- 同一 `dsh-app://` URL 新建 `<video>`，设置 `currentTime = 10`，读回 `0`。
- 同一文件先 `fetch` 成 Blob，再用 `createObjectURL`，seek 正常（10 → 播放到 10.75）。

媒体接口本身无问题，问题在自定义协议与 Chromium 媒体加载器的交互。另测回环 HTTP（`127.0.0.1:18080`）被页面拦截，`<video>` 报 `NotSupportedError`，不可作为替代方案。

### 2. 旧 seek 状态机把「落地位置不符」当成卡死

原逻辑在两次 `seeked` 后位置仍不符时直接 `node.load()`，媒体元素被重置，时间回到 0。现在只有在 `node.error` 存在时才走恢复流程；否则放弃该次 seek，把时间同步到真实位置，不再重置元素。

### 3. 松手后的起播与 seek 抢跑

松手时只恢复「拖动前是否正在播放」，用户原本暂停或已播到片尾时不会起播；同时 `play()` 可能早于 commit seek 落地，AV1 等编码下会让播放停在原帧。0.6.5 已引入 seek 队列与 `play` 标记，本轮保留并补齐 Blob 桥接后的时序。

## 修复

- **Blob 桥接**：预览源先 `fetch`（`credentials: 'same-origin'` + `AbortController`）再 `blob()`，用 `createObjectURL` 交给 `<video>`。缓存最多 2 个预览，超出后 revoke 最旧；组件卸载时 abort 并 revoke 全部；fetch 失败或 Blob 为空时回退直接使用原 URL。
- **加载态**：媒体准备期间显示细圆环（`.vw-buffer`，无文字），`loadedmetadata` 后置 `ready`，此前 seek 只排队不写 `currentTime`。
- **松手起播**：播放头与入/出点拖拽松手时提交最终 seek 并置 `play`；`pumpSeek` 在最后一次 `seeked` 排空后调用 `play()`，不依赖拖动前状态。入/出点松手从裁剪窗口起点起播，播放头松手从落点起播。
- **片尾循环**：裁剪窗口存在时 `ended` 回到入点并继续播放；拖到出点后同样回环。
- **状态清理**：媒体源切换时清空 `seekQueue` 的 target、play、recover 与全部定时器，避免旧请求落到新视频。

## 代价与边界

- Blob 方案按文件体积占用内存，缓存两个预览。大文件（数百 MB 以上）需要观察内存峰值；未实测 1GB 以上原片。
- 回退直接 URL 时仍受 `dsh-app://` 协议 seek 限制，表现为「能播放但拖动不生效」。这是降级路径，不是修复路径。
- 未改 `lib/media.js` 的 `no-store` 策略，媒体缓存头仍是遗留项。
- `dsh-app://` 协议为何在 seek 后不再发 Range 未深挖（属 Electron/Chromium 行为），Blob 桥接是绕行方案。

## 验证

- 客户端测试 71 项、全量 `npm test` 200 项通过（vitest）。
- DSH Desktop live 槽位真实 UI 复测，样片 `eac1c11c-7eb3-4dfe-bf9a-ac9b559fe2fe`（37.22s，AV1 1080p，720p H.264 代理已就绪）：
  - 原片页签：播放头从 28s 拖到 8.4s，松手后 `play`/`playing` 触发，8.6s → 10.8s → 13.2s 持续推进；拖动约 400ms 内写入 `currentTime` 5 次，单次落地小于 100ms。
  - 剪辑后页签：同样从 28s 拖到 8.4s，松手后 8.42s 起播并推进到 13.1s。
  - 入点从 0 拖到 18s：松手后 18.06s 起播。
  - 出点收到 20.5s：观察到 20.33 → 18.04、20.45 → 18.18 两次回环。
  - 裁剪窗外点击：回到入点 18.2s 继续播放。
- 未验证：Windows 与浅色主题下的本轮 Blob 桥接复测；超大文件内存峰值；`no-store` 调整后的缓存行为。

## 安装

- live 槽位已用整包备份后替换，备份在 `~/Library/Application Support/dsh-desktop/harness/backups/video-workbench-20261211-190019`。
- 槽位 `package.json` 版本保持 `0.2.1`。
- 重启 Harness 后复测；本轮验证使用带调试端口的诊断实例，正式使用前应正常重启。
