# CHANGE-017：v0.15 Android 锁屏适配、中文识别、弹窗与透明图标

**规格**：`SPEC-lockscreen-reminder-wallpaper v0.15`  
**基线**：`CHANGE-016`  
**状态**：代码实施完成；自动检查 PASS；Android APK/真机验收 NOT_TESTED

## 实施结果

Android 原生锁屏绘制已从固定 `1080f` 比例和固定卡片参数改为依据当前窗口实际宽度、高度和宽高比动态计算。卡片宽度、左右安全边距、卡片高度、行距、符号框、主文字字号和元信息字号会随屏幕尺寸收缩或放大；符号、主文字和元信息整体按卡片中心垂直排列。目标尺寸不再用资源显示尺寸覆盖当前窗口尺寸，降低 Pixel Fold 外屏使用内屏宽度参数而造成的蒙版过宽、符号消失和文字裁切风险。

锁屏标题已改为 `眼前X件事`，其中 X 使用当前实际同步到锁屏的提醒数量；标题颜色根据内置背景或自定义背景的采样明暗自动选择深色/浅色。白色提醒卡片中的主文字和元信息固定使用深墨绿色/灰绿色，避免深色背景模式下因继承浅色背景文字而不可读。

提醒文本解析增加繁体中文等价规范化，包括 `週/點/鐘/後/個/這` 等常用变体，再沿用现有日期、时刻、上午/下午、半小时和“个字”规则。规范化只用于识别和提取，保存的提醒文字仍保留用户输入；增加繁体样例回归测试。

发布成功弹窗标题改为 `已发布到壁纸`，正文简化为锁屏壁纸已更新的短说明。删除确认弹窗标题改为 `删除这条提醒？`，按钮并列为 `确认删除`、`取消`；提醒卡片打叉按钮现在进入删除确认，不再触发完成/撤销完成流程，删除成功后不再显示第二个撤销弹窗。

Android 锁屏通知设置引导新增 `一键进入：锁屏界面上的通知`，并将两条说明标题统一为“如果要关闭指定 App 的锁屏通知”和“如果要隐藏全部的锁屏通知”。应用通知入口继续优先调用所有 App 应用通知列表，锁屏通知入口调用锁屏通知 Intent；两者均回退到系统通知总设置，再回退到系统设置。

KeepInView 透明 Logo 已生成并用于 Expo 应用图标和启动图标。外围连接的浅色画布被设为透明，Logo 内部图形和文字保留。系统启动器可能继续添加自身蒙版，但 App 不再提供白色外围底图。此前用户要求的 `package.json` 双入口也已恢复：`pnpm android/ios` 使用 `expo run:*`，`pnpm preview` 使用 `expo start --android`，既有 `pnpm start` 生产服务保持不变。

## 验证结果

| 检查项 | 结果 | 证据 |
|---|---|---|
| `pnpm check` | PASS | TypeScript 无错误 |
| `pnpm test` | PASS | 65 passed，1 skipped |
| `pnpm lint` | PASS | 无 lint 错误 |
| `git diff --check` | PASS | 无空白错误 |
| Expo Web export | PASS | 6 条静态路由导出成功 |
| Expo public config | PASS | `name=KeepInView`；icon/splash 使用透明 Logo |
| Expo Android prebuild | PASS | 原生工程生成成功，随后清理临时 `android/` |
| 透明图标资源检查 | PASS | 1024×1024，外围 alpha 为 0，Logo 内容保留 |
| Android APK 构建 | NOT_TESTED | Sandbox 缺少 `ANDROID_HOME`/`ANDROID_SDK_ROOT`、Android SDK 和 `adb` |
| Pixel Fold Android 17 内屏 | NOT_TESTED | 需要安装 APK 后真机验证 |
| Pixel Fold Android 17 外屏 | NOT_TESTED | 需要安装 APK 后真机验证 |
| 其他 Android 宽高比 | NOT_TESTED | 无可用 Android 真机/模拟器 |
| Android 两条通知 Intent | NOT_TESTED | 需要真实设备确认系统实际落点 |

## 范围与风险

未改变提醒实体、数据库/本地存储结构、迁移规则、排序、状态颜色阈值、背景裁切规则、声音/震动、后台刷新、云同步或 iOS 功能。Android 原生绘制和系统设置 Intent 的最终效果仍受设备系统版本影响；源码和 prebuild 通过不等同于 Pixel Fold 真机验收通过。
