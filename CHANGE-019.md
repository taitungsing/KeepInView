# CHANGE-019：v0.17 背景切换、午夜解析、图片兼容与语言刷新

## 基线与确认

- 基线：`v0.16` / `CHANGE-018`
- 已确认规格：`SPEC-lockscreen-reminder-wallpaper v0.17`
- 关联范围：`US-017-01` 至 `US-017-06`
- 平台：Android Native APK；不新增 iOS 功能

## 本轮只做

本轮修复自定义背景与四种预设纯色背景的切换、Android 壁纸 payload 误用旧自定义 URI、今天晚上 12 点的次日午夜解析、图片选择器兼容处理、锁屏预览位置与显示方式标签、锁屏通知设置标题和按钮颜色，以及系统语言变化后的界面刷新。

## 必须保持

提醒数据结构、本地存储、提醒排序、状态颜色阈值、后台刷新、AlarmManager、通知路径、语音识别关键词、默认背景颜色、双 Android 架构和 Release 压缩配置均保持不变。用户输入的提醒文字不翻译。

## 已实施

- 预设背景作为当前 `backgroundId` 时，Android 发布 payload 的 `backgroundUri` 强制为 `null`；保留的自定义 URI 只在选中自定义背景时使用。
- 增加“今天晚上/夜里/午夜 12 点”滚动到次日 `00:00` 的解析规则；“今天中午 12 点”保持当天 `12:00`。
- 图片权限请求改为标准无参数调用，关闭易导致部分厂商失败的内置裁剪流程，限制为单张图片选择，并校验可用的图片 MIME 类型。
- 锁屏预览右侧补充 `位置 · 显示方式`。
- “通知设置”改为“锁屏通知设置”；两个快捷按钮使用相同背景颜色。
- 本地化 hook 使用 Android/iOS locale 来源，并在 App 启动及回到前台时刷新语言状态。
- 增加背景 payload 与午夜解析回归测试。

## 完成定义与测试

- `AC-017-01` 至 `AC-017-06`：以自动化和源码检查覆盖；真实 Android 图片选择器、语言切换和壁纸发布需真机验证。
- `pnpm check`：已通过。
- `pnpm test`：已通过，69 passed、1 skipped。
- `git diff --check`：已通过。
- `pnpm lint`、Expo Web export、Expo public config：待本轮最终检查。
- Android APK 构建、APK 体积和真机验收：若环境无 Android SDK/adb，标记 `NOT_TESTED`。
