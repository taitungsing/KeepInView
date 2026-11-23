# CHANGE-018：v0.16 纯色背景、全局多语言与 Android Release 瘦身

## 范围

本轮仅实施已确认的 `SPEC-lockscreen-reminder-wallpaper v0.16`：四张默认背景改为纯色；更新首页品牌、数量和背景文案；完善 Android 通知设置文案结构；为 App 自有文字加入简体中文、繁体中文、英文及英文回退；在保留 `armeabi-v7a + arm64-v8a` 的前提下启用 Release 代码与资源压缩。

## 已实施

- 新增 `lib/i18n.ts`，提供系统语言识别、三套消息资源、英文回退和参数化翻译。
- 默认背景颜色更新为 `#9DB0BE`、`#D4B0B5`、`#9CAF88`、`#B5A89C`；默认背景不再携带图片 source。
- JS 首页缩略图和锁屏预览支持无图片 source 的纯色背景；自定义背景继续使用图片。
- Android 原生 `Canvas` 使用四种新纯色，并移除默认背景旧抽象线条绘制。
- 首页、编辑弹窗、锁屏预览及通知设置等已接入本地化资源，模式与锁屏位置标签改为翻译键。
- Android Release 配置增加代码压缩和资源压缩，同时保留双 ABI。

## 检查结果

- `pnpm check`：PASS。
- `pnpm test`：待本轮最终检查。
- `pnpm lint`：待本轮最终检查。
- `git diff --check`：待本轮最终检查。
- Expo Web 导出、public config：待本轮最终检查。
- Android APK 构建与实际体积：若当前 Sandbox 仍缺少 Android SDK/adb，标记 `NOT_TESTED`。
- Android 真机语言切换、通知弹窗视觉效果和锁屏纯色实测：`NOT_TESTED`，需在 APK 可构建后验收。

## 非目标

本轮不改变提醒数据结构、本地存储、排序、状态阈值、语音业务规则、后台刷新、通知机制、iOS、登录、云同步以及未明确要求的 UI 和交互。
