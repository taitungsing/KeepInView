# CHANGE-013：v0.11 Android 壁纸与提醒显示统一修复

**基线**：CHANGE-012 / `SPEC-lockscreen-reminder-wallpaper v0.11`

**已确认规格版本**：`SPEC-lockscreen-reminder-wallpaper v0.11`

**目标 / 关联 US**：US-013-01 至 US-013-07；AC-013-01 至 AC-013-07；重点设备 `Google Pixel Fold / Android 17`

## 本次只做

- 将编辑提醒卡片、锁屏预览和 Android 最终壁纸统一为“状态色外框代表符号 + 上行提醒文字 + 下行日期/时刻/每日/紧急/重要/到点元信息”的结构。
- 将提醒文字本地保存、编辑和各展示层上限统一为 12 个 Unicode 字符。
- 让语音、手动修改和删除文字后的最新完整输入驱动日期/时刻重新解析，并清理已删除的旧自动识别结果；无日期时按当天/已过去时刻顺延明天处理。
- 调整首页位置/显示方式/背景/系统通知设置的顺序与紧凑布局，通知入口打开 Android App 通知列表并使用通用文案。
- 为 Android 原生壁纸增加 centerCrop、自适应 Bitmap 尺寸、锁屏/系统异常诊断和明确失败反馈，重点覆盖 Pixel Fold / Android 17。
- 快速输入直接提交；未指定符号时使用“其他”分类中的闹钟符号。

## 允许修改范围

- `app/(tabs)/index.tsx`
- `components/reminder-card.tsx`
- `components/reminder-preview.tsx`
- `components/edit-reminder-sheet.tsx`
- `hooks/use-speech-recognition.ts`
- `hooks/use-reminder-store.ts`
- `lib/reminder/rules.ts`
- `lib/reminder/speech-parser.ts`
- `lib/reminder/android-wallpaper.ts`
- `lib/reminder/types.ts`（仅必要的投影类型）
- `modules/lockremind-android/android/src/main/java/expo/modules/lockremindandroid/LockRemindAndroidModule.kt`
- `schema.md`、`plan.md`、`TODO.md`、相关测试

## 必须保持

- 事项、设置、自定义图片和语音原始内容仍只保存在设备端，不新增云同步或产品事项后端写入。
- `showOnLockScreen` 仍只是锁屏同步开关，关闭不完成、不删除事项。
- 完成和删除仍保持现有二次确认/撤销边界；不执行破坏性数据清理。
- 内置背景、隐私显示模式、通知调度和 iOS 延后范围不扩大。
- 旧 AsyncStorage v2/v1 数据可读取；缺失的 `showOnLockScreen` 默认开启，缺失/非法位置默认 `CENTER`。

## 不在范围

- 不实现完整 Emoji 键盘。
- 不自动关闭其他 App 的通知。
- 不承诺未经真机验证的所有 Android 厂商兼容。
- 不新增 Android 动态壁纸服务或云端语音服务。
- 不在本轮实现 iOS 壁纸位置适配。

## 实现前检查

- 已确认 v0.11，用户明确授权开始 Android 开发。
- 已读取 app-requirements-compiler 的实现切片规则、WebDev、UI Design System、Schema Guard。
- WebDev TypeScript post-edit diagnostics 已注册。
- 项目为“产品事项纯 AsyncStorage + starter Drizzle/MySQL 用户表”多模式；本轮不修改数据库表/RLS。

## 完成定义

- `AC-013-01`：四种状态摘要一行显示，数量字号大于状态含义字号，使用实心小圆点。
- `AC-013-02`：预览、编辑卡片和 Android 壁纸统一使用代表符号颜色外框和 12 字提醒文字；移除提醒行状态小圆点及重要/紧急彩色胶囊。
- `AC-013-03`：位置与显示方式位于编辑提醒之前；位置只保留上方/中间/下方按钮；背景之后显示系统通知设置卡片；按钮文案为“打开本机应用通知”。
- `AC-013-04`：最新完整文本变化会重新解析日期/时刻；删除日期或时刻表达会清空旧自动识别值；无日期默认当天，已过去时刻顺延明天。
- `AC-013-05`：自定义背景在预览和原生壁纸中使用 centerCrop，不变形、不留黑边。
- `AC-013-06`：快速输入箭头直接提交；未指定符号使用闹钟符号。
- `AC-013-07`：Pixel Fold / Android 17 发布成功必须真实应用壁纸；失败必须显示失败原因/指导，不得假成功。

## 回归范围

- `pnpm check`
- `pnpm test`
- `pnpm lint`
- `git diff --check`
- Expo Web export / Preview smoke check
- Android development build 与真实 Pixel Fold / Android 17：若本 Sandbox 无设备，标记 `NOT_TESTED`

## 失败/回滚

- 若 TypeScript、测试或原生源码校验失败，先修复本切片内问题，不扩大产品范围。
- 若 Pixel Fold 仍无法发布，保留明确失败结果与原生错误摘要，标记真机验收 `FAIL`，不得显示成功。
- 回滚只恢复代码和设置读取逻辑，不删除已有 AsyncStorage 数据或自定义背景文件。

## 实施后报告

### 实际改动

- 完成编辑卡片、锁屏预览和 Android 壁纸的统一两行格式：状态色加粗外框代表符号、最多 12 个 Unicode 字符的提醒文字、日期/时刻及每日/紧急/重要/到点元信息。
- 完成最新完整输入重解析、日期/时刻旧值清理、无日期默认当天、已过去时刻顺延明天，以及当前日期/时间示例。
- 完成首页状态摘要、位置/显示方式顺序、背景选择和通用 Android 应用通知入口调整；快速输入直接提交并默认使用闹钟符号。
- 完成 Android 自适应 Bitmap、centerCrop、自定义背景失效 URI 降级、`setBitmap` → `setStream` 回退和明确异常传播。

### 验证结果

| 项目 | 结果 | 证据 / 说明 |
|---|---|---|
| `pnpm check` | PASS | TypeScript 无错误 |
| `pnpm test` | PASS | 59 passed，1 skipped |
| `pnpm lint` | PASS | ESLint 通过 |
| `git diff --check` | PASS | 无空白错误 |
| `pnpm exec expo export --platform web` | PASS | Web bundle 与 6 个静态路由生成成功；`dist/` 被 `.gitignore` 忽略 |
| 首页 JSX / TypeScript 结构审阅 | PASS | 位置、显示方式在编辑提醒前；通知入口在背景选择后 |
| Android Kotlin 静态审阅 | PASS | 原生源码完成 URI、Bitmap、WallpaperManager 回退路径检查 |
| Android development build | NOT_TESTED | Sandbox 未提供可用 `kotlinc`，Module 无独立 Gradle wrapper |
| Google Pixel Fold / Android 17 真机 | NOT_TESTED | 未连接真实设备，不能宣称兼容 |

### 剩余风险与验收边界

- 必须使用包含本地 Expo Module 的新 Android development build，在 Pixel Fold / Android 17 上验证 `setBitmap`、`setStream`、锁屏权限、折叠屏尺寸和真实锁屏排版。
- 当前 `currentWindowMetrics`、系统锁屏组件占位和第三方输入法行为只能在真机确认。
- 若真机发布失败，需保留弹窗中的明确失败信息和原生错误摘要，不得把异常结果显示为成功。
