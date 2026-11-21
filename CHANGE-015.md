# CHANGE-015：v0.13 默认闹钟符号与 Android 壁纸排版

**规格**：`SPEC-lockscreen-reminder-wallpaper v0.13`  
**状态**：代码实施完成；JS/Web 验证 PASS；Android APK 构建 FAIL（环境缺少 Android SDK/adb）；真机 NOT_TESTED。

## 已实施

- 新增统一常量 `DEFAULT_REMINDER_SYMBOL_ID = "alarm"`。
- 首页底部快速输入、首页右上角语音入口、编辑提醒弹窗新建共用 alarm 默认值，显示为 `⏰`。
- 旧事项迁移时，缺少 `symbolId` 或 `symbolValue` 的记录统一迁移为 `emoji/alarm`；已有明确的 `dot` 或其他符号不改写。
- 旧数据若声明 `textBadge` 但缺少徽标值，迁移为普通 `emoji/alarm`，避免类型和值不一致。
- Android 原生壁纸调整：增大卡片高度、行距、符号框、符号字号、主提醒字号、下行元信息字号、描边宽度和左右安全边距。
- 增加默认符号映射回归测试。

## 验证结果

| 检查项 | 结果 | 证据 |
|---|---|---|
| `pnpm check` | PASS | TypeScript 无错误 |
| `pnpm test` | PASS | 64 passed，1 skipped |
| `pnpm lint` | PASS | 无 lint 错误 |
| `git diff --check` | PASS | 无空白错误 |
| `pnpm exec expo export --platform web` | PASS | Web 静态导出成功 |
| Expo prebuild | PASS | 临时 Android 工程曾生成，随后清理 |
| Android APK | FAIL | `ANDROID_HOME`/`ANDROID_SDK_ROOT` 未设置；默认 SDK 路径不存在；`adb` 不存在 |
| Pixel Fold / Android 17 真机 | NOT_TESTED | 没有 APK，无法安装验证 |

## APK 阻塞说明

执行 `npx expo run:android --variant release --no-bundler` 时，Expo prebuild 成功，但 Android 编译/安装阶段失败：当前 Sandbox 没有 Android SDK、Gradle 可用环境和 `adb`。本轮未生成 APK，也未把 Expo prebuild 临时目录提交到项目。

## 保持范围

- 未改变提醒文字 12 Unicode 字符上限。
- 未改变编辑列表输入顺序、锁屏排序和状态颜色规则。
- 未新增云同步、账号、数据库字段或产品事项后端写入。
- iOS 不在本轮范围。
