# CHANGE-008：输入解析、符号显示、编辑简化、键盘避让与 Android 应用修复

## 基线

- 已确认规格：`SPEC-lockscreen-reminder-wallpaper v0.5`
- 实施环境：Manus Cloud Mobile / Expo Router + React Native + TypeScript
- 关联故事：`US-01` 至 `US-07`

## 本次只做

1. 扩展中文语音/文字解析，支持相对日期、中文年月日、上午/下午、半小时和完整分钟，并回填事项文本、日期、时刻。
2. 修复预置符号的存储与显示映射，兼容旧数据中的 Emoji label 和新数据中的 symbol id。
3. 修复 1–2 个汉字文字徽标的输入、校验、保存和列表/预览显示。
4. 将重要/紧急按钮改为纯文字，并把每日重复、重要、紧急合并为一行。
5. 改进首页底部快速输入：文字提交先走同一解析器，键盘出现时输入栏避让键盘。
6. 修复 Android 一键应用的 JS 适配器：传播当前背景 URI、规范化原生状态、保护并发点击，并确保只有原生明确返回成功才显示成功。
7. 增加对应单元测试和回归验证。

## 必须保持

- 本机 AsyncStorage 仍是事项和设置的权威来源；不新增云端 API。
- 在线系统语音识别边界不变；解析失败不得覆盖已有有效字段。
- 颜色阶段、通知排程、隐私显示模式、完成语义、自定义背景和 iOS 适配契约不改变。
- Cloud/Web/Expo Go 不伪造 Android 锁屏成功；真实 WallpaperManager 仍需 development build + 设备验收。
- 使用项目现有静谧夜航仪表视觉方案，不重置 UI 设计系统。

## 完成定义

- AC-008-01 至 AC-008-09 全部有对应实现或诚实标记 `NOT_TESTED`。
- `pnpm check`、目标文件 lint、`pnpm test` 和 Expo Web 导出通过。
- 现有语音、规则、通知、Android/iOS 隐私投影、自定义背景测试回归通过。
- Cloud Preview 可加载且 Metro 健康；Android 原生真实锁屏结果标记 `NOT_TESTED`。

## 回滚

回滚 CHANGE-008 代码和测试即可恢复 v0.4/v0.5 之前的编辑与输入路径；不删除已有本机数据，不执行破坏性存储迁移。

## 实施结果（2026-11-17）

Cloud checkpoint：`4355cd6`。

- 已完成中文日期/时刻解析：支持 `明天上午8点半`、`11月21日 下午2点30分`，文字快速输入与编辑区共用解析器；仅时刻时保留日期为空并提示补充。
- 已修复预置符号 id 与 Emoji label 的兼容显示；文字徽标可保存并显示 1–2 个汉字；重要、紧急、每日重复已合并为同一行纯文字控件。
- 已加入键盘高度监听，底部快速输入栏在系统键盘出现时上移；快速输入提交会自动回填日期和时刻。
- 已将 `lockremind-android` 纳入本地依赖并验证 Expo Android 自动链接能发现 `LockRemindAndroidModule`；原生绘制支持自定义文件背景，JS 只在 WallpaperManager 明确返回 `APPLIED` 时报告成功。
- 验证通过：`pnpm check`；目标文件 ESLint；`pnpm test`（7 个测试文件通过，48 passed，1 skipped）；Expo Web export（`INDEX_OK`）；CNG 根目录无 `android/`、`ios/`。
- `NOT_TESTED`：真实 Android development build、`WallpaperManager.FLAG_LOCK` 系统权限弹窗、真实锁屏壁纸效果、AppWidget 展示、真实系统键盘布局；Cloud/Web/Expo Go 不具备这些设备能力。
