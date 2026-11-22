# CHANGE-016：v0.14 Android 排版、应用通知入口与 KeepInView 图标

**规格**：`SPEC-lockscreen-reminder-wallpaper v0.14`
**状态**：代码实施完成；源码/Web 检查 PASS；Android APK 与真机验证 NOT_TESTED

## 实施结果

本轮仅修改已确认范围。Android 原生 Canvas 的 TOP 档位从 `height * 0.23f` 调整为 `height * 0.26f`，卡片高度调整为 `176f`，行距调整为 `194f`，符号框调整为约 `112f`，符号字号调整为约 `56f`，主提醒文字调整为 `46f`，元信息字号调整为 `27f`。内容起点从 `58f` 调整为 `94f`，符号之后的间距调整为 `134f`，对应整体向右移动 `36f`；以 1440px 截图换算约为 48px。

系统通知按钮现在显示为“一键进入：应用通知”。Android 端优先调用 `android.settings.ALL_APPS_NOTIFICATION_SETTINGS`，目标是所有 App 的应用通知列表；若系统拒绝该入口，则回退到 `android.settings.NOTIFICATION_SETTINGS` 总通知页。实现没有调用当前 KeepInView 自身的 `android.settings.APP_NOTIFICATION_SETTINGS` 详情入口。原有“关闭指定 App 的锁屏通知”和“关闭锁屏界面上的通知”两种引导继续保留。

品牌资源方面，Expo 显示名称已切换为 `KeepInView`，主图标替换为用户提供的 `KeepInView-master-1024.png`。用户提供的 Android mdpi/hdpi/xhdpi/xxhdpi/xxxhdpi、Google Play、iOS AppIcon 资源完整归档到 `assets/keepinview/`。已移除旧 adaptiveIcon 配置，避免对已包含圆角藏青背景的图标叠加旧前景/背景图层。

## 验证结果

| 检查项 | 结果 | 证据 |
|---|---|---|
| `pnpm check` | PASS | TypeScript 无错误 |
| `pnpm test` | PASS | 64 passed，1 skipped |
| `pnpm lint` | PASS | 无 lint 错误 |
| `git diff --check` | PASS | 无空白错误 |
| Expo Web export | PASS | 静态导出成功，6 条静态路由 |
| Expo public config | PASS | `name=KeepInView`，`icon=./assets/images/icon.png` |
| Expo Android prebuild | PASS | 原生工程生成成功，随后清理临时目录 |
| Android APK | NOT_TESTED | 本 Sandbox 仍缺少 Android SDK/adb，未声称生成 APK |
| Pixel Fold / Android 17 | NOT_TESTED | 需要实际 APK 和真机安装验证 |

## 保持范围

没有改变提醒数据结构、迁移规则、事项排序、状态颜色阈值、语音解析、背景裁切、后台刷新、云同步、数据库或 iOS 功能实现。用户提供的预览 HTML/PNG 仍作为未纳入 App 源码的视觉参考文件保留。
