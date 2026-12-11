# 视频工作台 0.6.5

修复监控编辑弹窗「排除机构号」开关被裁切。

## 原因

- `.vw-form input[type=checkbox]` 的优先级高于 `.vw-switch-row input`，把开关轨道的计算尺寸从 38×22 压回 16×16。
- 滑块 `::after` 仍是 16×16，选中态右移 16px 后落在 16px 轨道之外，白色滑块凸出卡片右缘；行内容 `scrollWidth` 比容器多 19px，截图里只看到白色圆点、看不到完整轨道。

## 修复

- 普通复选框规则改为 `.vw-form input[type=checkbox]:not([role=switch])`，开关保留 38×22 轨道。
- 监控弹窗和设置弹窗共用的 `SwitchRow` 同步生效，未改布局与文案。

## 验证

- headless Chrome + DSH 深色 token，弹窗 532px（两列）与 480px（单列）两档截图：开关完整落在卡片内，`scrollWidth === clientWidth`。
- DSH Desktop live 槽位实测：新建监控 → 受众与时效，关闭与开启两态下轨道和滑块均完整落在卡片内，不再压到右侧内容。
- 客户端回归断言：开关 `role="switch"`、计算尺寸 38×22；回退旧选择器时该断言失败。
- 192 项测试通过。
