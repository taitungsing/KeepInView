# CHANGE-011：Pixel Android 真机反馈修复

- **基线**：`SPEC-lockscreen-reminder-wallpaper v0.9`
- **状态**：代码实施完成，等待 Cloud checkpoint 与真实 Pixel APK 回归
- **目标切片**：修复发布入口、状态说明、Pixel 锁屏安全区/密度、语音连续识别、编辑区、符号分类、自定义背景和锁屏时间显示。
- **平台**：本轮只改 Android 体验；iOS 入口保持现状。

## 本次只做

1. 在预览卡片标题栏右侧加入小型深墨绿色“发布到壁纸”胶囊按钮，移除独占一行的平台图标入口。
2. 合并状态数量与颜色含义，灰色使用“到点”，移除重复说明。
3. Android 原生壁纸采用安全区下移、紧凑单行事项，最多绘制 10 条；日期使用“X月X日”。
4. 提供 Pixel 锁屏通知设置引导；不尝试修改其他 App 的系统通知。
5. 延长语音停顿窗口，保留中间结果和日期/时刻解析后的完整事项文本。
6. 简化编辑区：日期/时刻格式提示、折叠符号分类、Emoji 面板、健康/还款/通用符号、统一重要/紧急样式。
7. 以叉号替代事项操作菜单，执行完成并移出当前列表；保留锁屏同步勾选。
8. 修复自定义背景选择、删除和替换的即时刷新。

## 必须保持

- AsyncStorage 是事项唯一产品数据源，不上传事项、语音或图片。
- `showOnLockScreen` 只控制锁屏/通知投影，不改变完成状态。
- Web/Expo Go 不伪造 Android 原生成功。
- 静态壁纸只在重新发布时按当前设备时间重新计算颜色，不承诺发布后自动重绘。

## 完成定义

- AC-011-01 至 AC-011-07 具备代码路径和目标测试/检查证据。
- `pnpm check`、目标 ESLint、`pnpm test`、Expo Web 导出和 Metro/API 健康检查通过。
- Android 原生源码保持 CNG 目录边界；真实 Pixel APK 结果单独标记 PASS/FAIL/NOT_TESTED。
- 修复结果写回本文件、`TODO.md`、`plan.md`，再创建 Cloud checkpoint。

## 当前风险

真实 Pixel development build/APK 尚未在本轮重新安装；WallpaperManager 权限、系统锁屏组件占位、语音停顿和第三方输入法表现需真机复测。

## 实施结果

- **代码改动**：主屏幕发布胶囊和状态图例、编辑弹窗折叠分类/Emoji 面板/键盘避让、卡片勾选与叉号、语音 hook/parser、中文日期规则、版本化自定义背景、Android Canvas 中部单行布局、Pixel 通知设置引导。
- **自动检查**：`pnpm check` PASS；`pnpm test` PASS（54 passed，1 skipped）；`pnpm lint` PASS；`git diff --check` PASS；`pnpm expo export --platform web` PASS；Metro 8081 返回 200，API 3000 监听正常。
- **语音样例**：后天、下下周三、再过 2 天、凌晨、下午和“3 个字”均已解析到预期日期/时刻；编辑区通过 `rawTranscript` 保留完整原始语句，存储层继续按 v0.9 锁屏规则截取前 10 个字符。
- **NOT_TESTED**：真实 Pixel APK 安装与 WallpaperManager 系统权限；Pixel 时钟/天气/第三方通知遮挡效果；微信输入法和 Gboard 的实际 2 秒停顿/中间结果；真实相册 URI 变更和文件删除；旧 APK 升级不清除应用数据时的历史资源迁移。
- **Cloud checkpoint**：`a35ec81`（本次记录更新后需生成新的 checkpoint 提交）。
