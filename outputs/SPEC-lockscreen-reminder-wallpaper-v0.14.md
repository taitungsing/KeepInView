# 锁屏提醒壁纸 App 变更规格

## 规格状态

- **规格 ID**：`SPEC-lockscreen-reminder-wallpaper`
- **版本**：`v0.14`
- **状态**：`CONFIRMED / IMPLEMENTING`
- **基线**：`v0.13` / `CHANGE-015`
- **变更单**：`CHANGE-016`
- **平台**：Android Native APK；iOS 仅接入已提供图标资产，不实施 iOS 功能
- **确认证据**：用户明确回复“确认 SPEC-lockscreen-reminder-wallpaper v0.14 并开始 Android 开发”

## 本轮范围

### US-014-01：Android 锁屏排版

- 锁屏位置采用已确认的 B 方案。
- 原生 TOP 档位由约 23% 调整为约 26% 屏幕高度，目标约向下移动 96px。
- Android Canvas 主提醒文字调整为 `46f`。
- 符号和卡片按接近 B 方案放大：符号框约 `112f`，符号字号约 `56f`，卡片高度约 `176f`，行距约 `194f`。
- 事项内容整体向右移动 `36f`；在 1440px 截图基准上约为 48px。

### US-014-02：应用通知入口

- 按钮文案为：`一键进入：应用通知`。
- 优先调用 Android `android.settings.ALL_APPS_NOTIFICATION_SETTINGS`，目标为所有 App 的应用通知列表。
- 如果系统不支持该 Intent，回退到 `android.settings.NOTIFICATION_SETTINGS`，即“设置 → 通知”总页。
- 不调用当前 App 自身的 `android.settings.APP_NOTIFICATION_SETTINGS` 详情页。
- 方法一“关闭指定 App 的锁屏通知”和方法二“关闭锁屏界面上的通知”继续保留在引导文案中。

### US-014-03：KeepInView 品牌资源

- Expo 应用显示名称切换为 `KeepInView`。
- 使用用户提供的 KeepInView 1024px 母版作为主图标。
- 保留用户提供的 Android mdpi/hdpi/xhdpi/xxhdpi/xxxhdpi、Google Play 和 iOS AppIcon 资源，归档在 `assets/keepinview/`。
- 移除旧自适应图标配置，避免对已含圆角藏青背景的用户图标再次叠加旧前景/背景。

## 非目标

不改变提醒数据结构、迁移规则、事项顺序、锁屏排序、状态颜色阈值、语音解析、通知权限申请、背景裁切、云同步、数据库或 iOS 功能实现；不修改未列入本规格的页面和交互。

## 验收与追踪

- **AC-014-01**：原生源码包含 TOP 约 26%、主文字 `46f`、符号框约 `112f`、右移 `36f`，并保持既有排序和状态颜色计算。
- **AC-014-02**：按钮显示“⼀键进入：应用通知”，优先进入所有 App 应用通知列表，失败时回退通知总页，不进入本 App 通知详情。
- **AC-014-03**：Expo 配置使用 KeepInView 主图标，Android 不再引用旧自适应图标三件套；提供多密度资产归档。
- **AC-014-04**：`pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check` 和 Expo Web export 完成；Android APK 构建与真机效果如环境不具备则标记 `NOT_TESTED`。

## 风险和限制

- Android 系统设置 Intent 的实际落点由设备/系统版本决定；必须在 Pixel Fold / Android 17 APK 上验证“应用通知”列表入口。
- 当前 Sandbox 没有 Android SDK/adb，原生 APK 构建预计仍可能无法完成；不得将源码检查替代真机验证。
