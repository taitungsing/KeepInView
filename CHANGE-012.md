# CHANGE-012：v0.10 Android 真机反馈修复

- **基线**：`SPEC-lockscreen-reminder-wallpaper v0.10`
- **状态**：代码实现完成；Cloud checkpoint `2fc62ea` 已保存；等待 Android development build 真机回归
- **平台**：Android APK；iOS 延后
- **关联规格**：`US-012-01` 至 `US-012-07`、`AC-012-01` 至 `AC-012-08`

## 本次只做

1. 修复语音中间结果累计逻辑，避免停顿后只剩最后一段，并把解析出的日期/时刻分别回填到编辑字段。
2. 调整日期/时刻格式提示的视觉间距和大小写显示。
3. 移除固定 Emoji 扩展面板与笑脸入口；保留代表符号分类、其他分类小黑圆点和“字”汉字徽标入口。
4. 重做状态摘要层级，移除“状态·数量/含义”，放大数量、缩小含义。
5. 增加保存到本地的 `TOP/CENTER/BOTTOM` 锁屏内容位置设置，并同步首页预览和 Android 壁纸发布。
6. 将 Pixel 系统锁屏通知设置入口改为首页始终可见，并保留两条手动设置路径。
7. 将 Android 壁纸提醒改为增大字体的紧凑两行卡片，减少右侧空白并保留中文日期时刻。

## 允许修改范围

- `types.ts`、`backgrounds.ts`、`use-reminder-store.ts`、`use-speech-recognition.ts`、`speech-parser.ts`
- `app/(tabs)/index.tsx`、`components/edit-reminder-sheet.tsx`、`components/reminder-preview.tsx`
- `lib/reminder/android-wallpaper.ts`
- `modules/lockremind-android/.../LockRemindAndroidModule.kt`
- 相关测试、`TODO.md`、`plan.md`、schema 登记册和本变更单

## 必须保持

- AsyncStorage 是事项与设置的本地权威来源；不新增云同步、账号或服务端存储。
- `showOnLockScreen` 只控制锁屏投影，不改变事项完成状态。
- 语音原文、事项文字和自定义图片不上传。
- Web/Expo Go 不伪造 Android 原生成功。
- 静态壁纸只在发布时按当前设备时间计算状态颜色。
- 日期格式继续使用 `MMDD` 输入、内部规范化日期和锁屏 `X月X日 HH:mm` 显示。

## 不在范围

- 完整 Emoji 键盘、Emoji 搜索、收藏和最近使用。
- iOS 锁屏位置设置。
- 自动修改其他 App 的系统锁屏通知。
- 发布后自动动态重绘静态壁纸。
- Android 各厂商系统锁屏布局的绝对兼容保证。

## 完成定义

- `AC-012-01` 至 `AC-012-08` 有代码路径和可观察验证证据。
- `pnpm check`、`pnpm test`、`pnpm lint`、Web 导出通过。
- 语音解析、位置设置、状态摘要、符号和 Android 壁纸相关回归测试通过。
- Android 原生源码保持 CNG 模块边界。
- 真正 Pixel APK 安装、系统设置跳转和锁屏截图结果独立标注 `PASS/FAIL/NOT_TESTED`。
- 完成后推送 `origin/main` 生成 Cloud checkpoint。

## 风险与回滚

- Android 语音识别服务可能仍由系统服务决定是否真正连续；若服务在短暂停顿后结束，App 只能保留累计结果并允许再次开始，不能强制系统服务持续录音。
- 两行卡片的实际可见数量受 Pixel 系统时钟/天气/通知和壁纸尺寸影响；通过位置档位提供可调回滚路径。
- 新增设置字段缺失或非法时回退 `CENTER`，不破坏旧版本本地数据。

## 实施结果（2026-11-20）

代码已完成：语音 hook 使用最终片段累计合并并支持清空缓冲；编辑弹窗按累计全文解析并回填日期/时刻；固定 Emoji 面板已移除；首页状态摘要、三档位置滑杆和固定 Pixel 通知入口已接入；预览和 Android payload 使用同一位置字段；Android Canvas 已改为两行大字卡片并保留中文日期时刻。

检查结果：`pnpm check` PASS；`pnpm test` PASS（55 passed，1 skipped）；`pnpm lint` PASS；`pnpm expo export --platform web` PASS；`git diff --check` PASS；WebDev TypeScript diagnostics 已注册且可用。Android 原生模块没有独立 Gradle wrapper，未在 Sandbox 执行 release build，需由 Dashboard Android development build 或真实 Pixel APK 验证。

真机状态：`NOT_TESTED`。尚未验证 Pixel 实机的语音实时显示、微信/Gboard 停顿行为、WallpaperManager 应用权限、锁屏实际字体/位置、系统设置跳转和不同通知占位组合。
