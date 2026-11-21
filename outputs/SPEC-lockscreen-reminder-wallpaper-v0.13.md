# 锁屏提醒壁纸 App 变更规格

## 规格状态

- **规格 ID**：`SPEC-lockscreen-reminder-wallpaper`
- **版本**：`v0.13`
- **状态**：`IMPLEMENTING`
- **基线**：`v0.12` / `CHANGE-014`
- **变更单**：`CHANGE-015`
- **平台**：Android Native APK；iOS 延后
- **确认证据**：用户明确回复“确认 SPEC-lockscreen-reminder-wallpaper v0.13 并开始 Android 开发”

## 本轮范围

### US-015-01：统一默认符号

所有新建入口，包括首页底部快速输入、首页右上角语音新建和“写下一件事”编辑弹窗新建，默认使用“其他”分类中的 alarm，保存为 `symbolType="emoji"`、`symbolValue="alarm"`，显示为 `⏰`。

### DATA-015-01：旧数据迁移

旧记录缺少 `symbolId` 或 `symbolValue` 时，迁移为 `emoji/alarm`。已有明确保存的 dot 或其他符号保持不变。旧记录声明 `textBadge` 但缺少徽标值时，迁移为普通 `emoji/alarm`，避免类型和值不一致。

### US-015-02：Android 原生壁纸排版

重新调整 Android 原生 Canvas 的符号框、符号字号、主提醒字号、下行元信息字号、卡片高度、行距、描边和左右安全边距。继续使用一次性静态 Bitmap 壁纸、最多 12 个 Unicode 字符、现有锁屏排序和状态颜色规则。

### AC-015-01：默认符号

三类新建入口生成的提醒默认均为 `⏰`；已有明确其他符号的事项不被覆盖。

### AC-015-02：迁移

缺少符号字段的旧事项迁移为 `emoji/alarm`；明确保存为 dot 的事项继续显示 `•`。

### AC-015-03：原生排版

新的 Android 原生渲染参数相对于 v0.12 实际增大，并保持符号、主文字、元信息、卡片和安全边距不裁切的目标。

### AC-015-04：构建与回归

运行 TypeScript 检查、测试、lint、diff 检查和 Web export；尝试生成 Android APK。无法构建时必须报告 FAIL/NOT_TESTED 和真实阻塞原因，不得宣称 APK 已生成或兼容真机。

## 非目标

不改变编辑列表输入顺序、锁屏排序、状态颜色阈值、事项文字上限、云同步、数据库结构或 iOS 范围。
