# CHANGE-014：v0.12 锁屏排序、动态状态与后台刷新

**规格**：`SPEC-lockscreen-reminder-wallpaper v0.12`  
**状态**：代码实施完成；Web/TypeScript 检查通过；真实 Android 构建与真机验证仍为 `NOT_TESTED`。

## 已实施

- 编辑提醒列表继续保持本地输入顺序，不在 store 层按发生时间重排。
- 锁屏预览和 Android 壁纸独立按当前时间排序：未来事项按距离升序，已到点事项置底，无完整日期/时刻事项最后并保持输入顺序。
- 预览、Android payload 和原生 Canvas 渲染按当前时间计算绿色、黄色、红色、灰色状态。
- Android 壁纸排版保留边距并放大符号、提醒文字和元信息；原生渲染最多展示 10 条。
- 预览下方增加排序说明；删除编辑输入框下方已废弃的语音结果文案。
- 新增 Android 原生 `scheduleLockScreenWallpaperRefreshes` 接口。
- 新增设备本地 `WallpaperRefreshScheduler`：为有完整时间且显示在锁屏上的事项安排发生前 24 小时、前 2 小时和到点刷新；使用 `AlarmManager.setAndAllowWhileIdle()`；刷新失败时保留上一张壁纸。
- 新增 SharedPreferences payload/计划缓存，并注册开机恢复接收器；不新增产品事项 AsyncStorage key、数据库表或云同步。

## 验证结果

| 检查项 | 结果 | 说明 |
|---|---|---|
| `pnpm check` | PASS | TypeScript 无错误 |
| `pnpm test` | PASS | 62 passed，1 skipped |
| `pnpm lint` | PASS | ESLint 无错误；仅有既有配置警告 |
| `git diff --check` | PASS | 无空白错误 |
| `pnpm exec expo export --platform web` | PASS | Web 静态导出成功 |
| Preview 移动端视觉检查 | NOT_TESTED | 尚未完成截图/交互复核 |
| Android Kotlin/Gradle 编译 | NOT_TESTED | 当前 Sandbox 无可用独立 Android wrapper/kotlinc |
| Pixel Fold / Android 17 真机 | NOT_TESTED | 未生成并安装本轮新 APK |
| 其他 Android 厂商兼容性 | NOT_TESTED | 不宣称全设备兼容 |

## 风险与边界

- Android AlarmManager 可能因 Doze、电池优化、厂商后台限制而延迟；系统延迟不被伪装成准时成功。
- 本轮继续使用一次性静态 Bitmap 壁纸，不改成动态壁纸服务。
- 后台接收器只读取设备本地缓存的最新 payload；事项正文和背景图片不上传服务器。
