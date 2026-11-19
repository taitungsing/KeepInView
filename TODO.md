
## CHANGE-010：v0.8 APK 反馈修复

**状态：已完成，Cloud checkpoint `ee9e7e4`；真实 Pixel APK 未回归**

- [x] 解析器清理“点钟/点半”等口语时间后缀，保留事项文本；保存统一截取前 10 个 Unicode 字符。
- [x] 日期与时刻输入旁增加 `MMDD`、`HHmm` 提示；编辑和快速输入保持单行短提醒布局。
- [x] 扩展场景符号目录，并支持自定义 Emoji/汉字徽标；预置符号保存、回显和原生投影使用可见 label。
- [x] 首页摘要合并为数量标题；预览最多显示 3 条，超过 3 条可打开完整预览弹层；状态点左置。
- [x] Android/Apple 平台入口改为紧凑图标；Android 本地 Expo Module 补齐 Gradle 配置并可被自动链接发现。
- [x] 编辑弹层在键盘打开时拦截返回，先收起键盘；右侧勾选改为 `showOnLockScreen` 锁屏同步开关，关闭不完成、不删除。
- [x] 自定义背景预览使用资源 key 刷新，删除/替换后不继续显示旧图片；旧事项缺失同步字段默认开启。
- [x] `pnpm check`、`pnpm test`（54 passed，1 skipped）、目标 ESLint、Expo Web 导出和 Metro/API 健康检查通过。

真实 Android development build、WallpaperManager 权限/锁屏效果、微信/谷歌输入法返回行为、系统相册与自定义图片生命周期仍标记 `NOT_TESTED`；当前截图中的“没有 Android 原生模块”来自旧 APK 或未纳入本地 Module 的构建，需用本次补齐 Gradle 配置后的新 APK 复测。

## CHANGE-011：v0.9 Pixel Android 反馈修复

**状态：代码实现完成，等待 Android development build 真机回归；Cloud checkpoint 待保存**

- [x] 预览标题栏接入深墨绿色“发布到壁纸”胶囊按钮；移除独占一行的 Android 图标入口。
- [x] 状态摘要合并为数量与含义：绿色 `>24h`、黄色 `≤24h`、红色 `≤2h`、灰色“到点”。
- [x] Android 原生 Canvas 事项下移到中部安全区，单行紧凑卡片最多 10 条；日期/时刻通过中文 `X月X日 HH:mm` 输出。
- [x] 增加 Pixel 锁屏通知设置引导，不修改其他应用的系统通知。
- [x] 语音识别开启中间结果、约 2 秒停顿参数和更多日期/星期/时段/广东“个字”解析；编辑区使用完整原始语句，存储层继续按锁屏规则截取前 10 个字符。
- [x] 符号按类别折叠，补充健身、还款、通用黑点；笑脸入口改为 Emoji 面板，汉字入口改为“字”。
- [x] 事项卡片用勾选同步开关 + 叉号完成动作；删除保留在编辑弹窗的二次确认路径。
- [x] 自定义背景切换到时间戳版本 URI，并在替换/删除时清理旧本地文件，避免旧 APK/同一路径缓存继续显示。
- [x] `pnpm exec tsc --noEmit`、`pnpm test`（54 passed，1 skipped）、`pnpm lint`、`git diff --check` 通过；扩展中文口语样例已人工核对。

真实 Pixel APK、WallpaperManager 权限、锁屏占位冲突、第三方输入法的实际停顿行为和相册文件删除仍为 `NOT_TESTED`。
