# Schema Registry（项目数据模型唯一事实来源）

## 1. 技术栈侦测登记

- 最后侦测日期：2026-11-21
- 数据模式：多模式；产品事项使用纯本地 AsyncStorage，starter 服务保留 Drizzle/MySQL 用户表
- 数据库引擎与版本：MySQL（starter 配置；本轮未新增或修改数据库表）
- ORM / SDK：Drizzle ORM `drizzle-orm`，版本以 `package.json` 为准
- 真实数据库 Schema：`drizzle/schema.ts`
- Migration 目录与命令：starter Drizzle migration；`pnpm db:push`
- 产品事项权威来源：设备端 AsyncStorage，不读写产品后端数据库
- 侦测证据：`hooks/use-reminder-store.ts`、`drizzle/schema.ts`、`package.json`

## 2. 纯本地存储登记

| 数据实体/Key | TypeScript 类型来源 | 存储来源 | Schema 版本 | 迁移策略 | 异常捕获与降级 |
|---|---|---|---|---|---|
| `lockremind.todo-items.v2` | `lib/reminder/types.ts` → `TodoItem[]` | React Native AsyncStorage JSON | v2 | `migrateItem()` 兼容 `occurAt`、旧 `symbolId`/label 和缺失字段 | 加载失败显示错误并提供重新读取 |
| `lockremind.display-settings.v1` | `lib/reminder/types.ts` → `DisplaySettings` | React Native AsyncStorage JSON | v1 | 与 `DEFAULT_DISPLAY_SETTINGS` 合并；`lockScreenPosition` 缺失或非法时回退 `CENTER` | 加载失败回退默认设置 |
| 自定义背景文件 | `DisplaySettings.customBackgroundUri` | Expo FileSystem 文档目录 | 本地资源 v1 | 选择时复制；移除时删除；旧 URI 继续可预览 | 复制/读取失败保留内置背景 |

### TodoItem 字段

`id`、`text`、`occurDate`、`occurTime`、`isImportant`、`isUrgent`、`symbolType`、`symbolValue`、`repeatDaily`、`showOnLockScreen`、`lastCompletedDate`、`status`、`createdAt`、`updatedAt`、`completedAt`。

`symbolValue` 新数据优先保存预置符号 id；读取时兼容历史 Emoji label；`textBadge` 保存 1–2 个汉字。

### CHANGE-008 数据策略

本轮不新增持久化 key，不改变字段名称或删除策略。输入解析只向现有 `occurDate`、`occurTime`、`text` 和 `symbolValue` 字段写入规范化值。Android 原生模块只读取 JS 投影 payload，不成为事项数据源。

### CHANGE-009 数据策略

本轮不新增持久化 key，不改变 `TodoItem` 字段或 AsyncStorage schema 版本。日期输入层接受默认 `MMDD` 和可选 `YYYYMMDD`，时刻输入层接受 `HHmm`；写入前统一规范化为 `occurDate=YYYY-MM-DD`、`occurTime=HH:mm`。已有 v2 数据无需迁移。

### CHANGE-010 数据策略

在既有 `lockremind.todo-items.v2` JSON 中加入兼容字段 `showOnLockScreen`；旧记录缺失时由 `migrateItem()` 解释为 `true`。关闭只影响通知与锁屏/原生投影，不改变事项的 ACTIVE 状态。保存入口使用 `truncateReminderText()` 取前 12 个 Unicode 字符；日期与时刻仍保存为内部规范化值。

### CHANGE-012 数据策略

在既有 `lockremind.display-settings.v1` JSON 中增加应用层字段 `DisplaySettings.lockScreenPosition`，允许值为 `TOP`、`CENTER`、`BOTTOM`，默认值为 `CENTER`。这是本地显示偏好，不新增数据库表、不改变事项实体、不上传服务端；旧设置缺失或非法时由 `normalizeDisplaySettings()` 安全回退为 `CENTER`。

### CHANGE-013 数据策略

本轮不新增持久化 key，不改变 `TodoItem` 字段或 AsyncStorage schema 版本。提醒文字上限统一由 `truncateReminderText()` 调整为 12 个 Unicode 字符，兼容读取时也按新上限规范化。语音/手动编辑只向既有 `text`、`occurDate`、`occurTime` 写入规范化值；没有日期表达时由编辑层按当天/已过去时刻顺延规则生成日期。Android 原生模块只读取 JS 投影 payload，不成为事项数据源。

## 3. 正式数据库表登记

### 表：`users`（starter 保留表，非产品事项数据）

- 真实来源：`drizzle/schema.ts`
- 应用层模型：`User`
- 用途：starter OAuth 用户资料；本产品不把提醒内容写入此表
- RLS：不适用（MySQL）
- 关联关系：当前无产品事项关联
- 字段事实：`id` 自增主键、`openId` 唯一非空、`name`、`email`、`loginMethod`、`role`、`createdAt`、`updatedAt`、`lastSignedIn`

## 4. 变更日志

| 日期 | 模式 | 变更内容 | 类型来源 | 验证结果 | 风险与回滚 |
|---|---|---|---|---|---|
| 2026-11-17 | 本地存储 | 登记 CHANGE-008 对现有事项字段的解析与符号映射变化；无新增 key | `lib/reminder/types.ts`、`hooks/use-reminder-store.ts` | `pnpm check`、`pnpm test` | 旧 symbol label 兼容；回滚代码不删除本地数据 |
| 2026-11-17 | 本地存储 | CHANGE-009 仅改变日期/时刻输入展示与校验；内部字段和 schema 版本不变 | `lib/reminder/rules.ts`、`components/edit-reminder-sheet.tsx` | `pnpm check`、`pnpm test` | 兼容旧 `YYYY-MM-DD`/`HH:mm` 数据；回滚不删除本地数据 |
| 2026-11-18 | 本地存储 | CHANGE-010 增加 `showOnLockScreen` 兼容字段和 10 字短提醒保存规则；无新 key | `lib/reminder/types.ts`、`hooks/use-reminder-store.ts`、`lib/reminder/rules.ts` | 待本轮最终检查 | 旧记录默认开启；回滚代码不删除本地数据 |
| 2026-11-20 | 本地存储 | CHANGE-012 增加 `DisplaySettings.lockScreenPosition` 三档位置偏好；无新 key，旧设置安全回退 | `lib/reminder/types.ts`、`lib/reminder/backgrounds.ts`、`hooks/use-reminder-store.ts` | 待本轮最终检查 | 仅影响预览和 Android 壁纸布局；回滚代码不删除本地数据 |
| 2026-11-21 | 本地存储 | CHANGE-013 将提醒文字保存/展示上限统一为 12 个 Unicode 字符；保留现有 key、字段和迁移边界 | `lib/reminder/rules.ts`、`hooks/use-reminder-store.ts`、`components/edit-reminder-sheet.tsx` | `pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check`、Expo Web export PASS；Android/Pixel Fold NOT_TESTED | 旧 v2 数据按新上限兼容读取；回滚不删除本地数据 |
| 2026-11-21 | 本地运行状态 | CHANGE-014 不新增产品事项 AsyncStorage key、字段、数据库表或云端写入；Android 后台刷新仅将最新壁纸 payload 与 AlarmManager 时间列表缓存于设备 SharedPreferences | `lib/reminder/android-wallpaper.ts`、`WallpaperRefreshScheduler.kt`、`AndroidManifest.xml` | TypeScript/测试/lint/Web export PASS；Kotlin/Gradle、Preview 截图、Android 真机 NOT_TESTED | 删除或取消同步时由最新 payload 取消旧计划；失败保留上一张壁纸 |
| 2026-11-21 | 本地事项迁移 | CHANGE-015 不新增 key、字段或数据库表；仅统一缺少符号字段的 v2 事项迁移为 `emoji/alarm`，明确保存的符号保持不变 | `hooks/use-reminder-store.ts`、`lib/reminder/symbols.ts` | `pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check`、Expo Web export PASS；APK 构建 FAIL（无 Android SDK/adb） | 迁移只在读取时规范化并沿用既有 AsyncStorage key；无符号删除或云端写入 |
