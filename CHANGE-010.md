# CHANGE-010：v0.8 APK 反馈修复

- **基线**：`SPEC-lockscreen-reminder-wallpaper v0.8`
- **状态**：已完成，Cloud checkpoint `ee9e7e4`
- **目标**：修复 v0.8 已确认的 11 项 APK 反馈，分为解析/符号、首页预览/同步开关、编辑键盘/背景/Android 调用链三组。

## 只做

1. 日期时刻解析保留事项文本，文字最多保存前 10 个 Unicode 字符。
2. 扩展符号目录并支持自定义 Emoji；重要/紧急样式统一。
3. 增加 `showOnLockScreen` 本机字段，默认开启；关闭只影响锁屏/原生投影和通知候选，不完成、不删除事项。
4. 首页摘要合并；锁屏预览支持 1–3 条直接展示、超过 3 条完整弹窗；状态点左置。
5. Android/iOS 应用入口改为紧凑平台图标；修复 Android 模块可用性反馈和 payload 过滤。
6. 编辑弹层键盘生命周期与底部保存按钮；日期/时刻格式提示。
7. 自定义背景删除/替换生命周期与最新 URI 刷新。

## 必须保持

- AsyncStorage 作为事项唯一产品数据源，不上传事项、语音或图片。
- 现有通知、颜色阶段、隐私模式和 Android/iOS 原生模块接口继续兼容。
- Web/Expo Go 不能伪造原生成功；真实 Android/iOS 设备结果单独标记。

## 完成定义

- AC-010-01 至 AC-010-13 全部具备代码路径或明确 `NOT_TESTED` 证据。
- `pnpm check`、目标文件 lint、`pnpm test`、Expo Web 导出通过。
- 旧 v2 本机事项可读取；无 `showOnLockScreen` 的旧事项迁移为开启。
- 变更结果写回本文件、`TODO.md`、`schema.md` 和 `plan.md`，提交 Cloud checkpoint。

## 当前实现结果

- 中文解析器现在会清理“点钟/点半”等口语时间后缀；`明天早上7点钟起床` 保留为 `起床`，日期/时刻分别回填。
- 提醒保存统一截取前 10 个 Unicode 字符；日期/时刻输入旁显示 `MMDD`、`HHmm`。
- 符号目录扩展到社交、工作、交通、学习、生活、银行、健康、家庭、旅行、庆祝、休息、其他，并提供自定义 Emoji/汉字徽标输入。
- 首页标题合并为数量摘要；锁屏预览显示最多三条，点击进入全部事项弹层；平台按钮改为 Android/Apple 图标。
- 右侧勾选现在是 `showOnLockScreen` 同步开关；关闭不完成、不删除事项，只从锁屏/通知候选移除。旧事项缺失字段默认开启。
- 编辑弹层拦截键盘打开时的 Android 返回，先收起键盘而不关闭弹层；快速输入与编辑输入保持单行短提醒布局。
- Android 本地 Module 补齐 `android/build.gradle`，自动链接搜索已发现 `lockremind-android` 与 `LockRemindAndroidModule`。

## 当前验证

`pnpm check` 通过；`pnpm test` 通过（54 项通过，1 项既有认证测试跳过）；目标文件 ESLint 通过；Expo Web 导出生成 `index.html`；Metro 返回 HTTP 200，API 端口正常；自动链接搜索发现 Android Module。

## NOT_TESTED

尚未在用户 Pixel 真机上重新安装包含本次构建配置的 APK，因此 Android `WallpaperManager.FLAG_LOCK` 成功设置、系统权限、微信/谷歌输入法返回行为和真实锁屏多事项效果仍需真机回归。当前 APK 弹出“没有 Android 原生模块”的根因已缩小到旧 APK/未重新构建本地 Module 或构建链未纳入 Gradle；本次补齐 Gradle 配置后必须重新生成并安装新 APK 再判断。
