# 锁屏提醒壁纸 App 开发待办

## CHANGE-001：核心事项列表与隐私预览

**状态：已完成（Cloud Preview 可运行；原生系统能力未测）**

- [x] App 打开后默认进入事项列表首页，而不是 starter 欢迎页。
- [x] 用户可以在底部文字输入框输入事项并保存；保存前文字不能为空。
- [x] 事项至少包含文字、发生时间（可为空）、重要性、紧急性、代表符号和完成状态；本轮提供默认值，并为后续编辑面板保留数据结构。
- [x] 用户可以查看当前活动事项、标记完成和删除事项；完成或删除后不再进入当前提醒列表。
- [x] 事项和设置使用本机 AsyncStorage 保存；重新加载后仍可恢复；加载失败时显示错误和重试入口。代码路径已覆盖，当前未在真实手机上做持久化回归。
- [x] 距离发生时间大于 24 小时显示绿色；小于等于 24 小时且大于 2 小时显示黄色；小于等于 2 小时显示红色；到达或过去显示灰色；无发生时间保持绿色。
- [x] 预览/展示模式至少支持显示具体时间+文字、显示具体时间+代表符号、显示具体时间+文字+代表符号；展示不得输出当前模式隐藏字段。
- [x] 至少三种淡雅抽象简笔画背景可选；背景保持低饱和，事项文字/符号具有足够反差。
- [x] 当前切片不把 Cloud 服务端作为事项数据源，不上传事项、原始语音或本地图片。
- [x] `pnpm exec tsc --noEmit`、`pnpm lint` 和 `pnpm test` 完成；原生语音、通知、Android 壁纸和 iOS Widget 在本轮标记为未实现/未测，不伪造成功状态。

### 实际验收证据

`pnpm exec tsc --noEmit --pretty false` 通过；`pnpm lint` 通过；`pnpm test` 通过（29 项通过，1 项既有认证测试跳过）；Metro 8081 返回 HTTP 200，API 3000 正常监听并返回模板根路径 404。颜色阶段边界和隐私投影由 `lib/reminder/rules.test.ts` 覆盖。

### 本轮未测 / 未实现

Expo Web/Cloud Preview 不能证明麦克风、系统通知、震动、Android WallpaperManager、Android 锁屏组件、iOS WidgetKit 或原生 AsyncStorage 在真实设备上的行为。这些能力保留到后续切片，并在真实 Android/iOS 构建或设备检查中验收。

## 后续切片

- [x] CHANGE-002：完整编辑面板、时间/重要/紧急/符号选择和删除确认；扩展为分离日期/时刻、中文语音回填、语义符号、每日开关、完成撤销、键盘避让和四张背景。
- [x] CHANGE-003：在线语音识别及权限、网络、无匹配失败路径已并入 CHANGE-002；真实 Android/iOS 权限弹窗仍未在设备上回归。
- [x] CHANGE-004：本地通知、声音/震动设置和阈值重建；真实设备通知展示仍未测。
- [x] CHANGE-005：Android 壁纸与锁屏通知/组件适配；Cloud Web/Expo Go 不替代真实 Android 验收。
- [x] CHANGE-006：iOS WidgetKit、通知和手动设置图片引导；共享投影源码已实现，原生设备验收未测。
- [x] CHANGE-007：自定义图片、裁切、安全区和对比度保护；真实相册权限与原生资源生命周期仍未实测。
- [x] CHANGE-008：输入解析、符号显示、编辑简化、键盘避让和 Android 原生模块接入；真实设备原生验收未测。

## CHANGE-004：本机通知、声音/震动与阈值重建

**状态：已完成，Cloud checkpoint `1b32e37`；原生设备通知未测**

- [x] 完整日期+时刻的单次事项可进入本机通知排程；没有完整时间的事项不生成通知。
- [x] 每日事项预排未来 30 个日历日；当天实例完成后跳过当天剩余排程，下一日继续。
- [x] 新建、编辑日期/时刻、每日开关、完成、撤销完成、删除和通知设置变更后，会取消旧排程并重建未来排程。
- [x] 新增“本机提醒通知、声音、震动”设置；通知正文遵循 TEXT、SYMBOL、TEXT_SYMBOL 隐私模式。
- [x] 通知权限拒绝或 API 不可用时仍保存事项，并显示可恢复提示；不上传事项内容。
- [x] 通知纯函数测试、TypeScript 检查、目标文件 lint 和 Web 导出通过。

### CHANGE-004 未测项

真实 Android/iOS development build 中的权限弹窗、通知声音、震动、锁屏隐私展示、系统静音/勿扰、省电和厂商后台策略仍标记为 `NOT_TESTED`，不以 Cloud Web Preview 结果替代。

## CHANGE-005：Android 壁纸与锁屏通知/组件适配

**状态：已完成，Cloud checkpoint `1340ce2`；原生设备验收未开始**

- [x] Android 原生适配器接收当前隐私投影，使用 `WallpaperManager.FLAG_LOCK` 生成并设置锁屏图片；权限拒绝或写入失败返回可读状态。源码已实现，真实执行 `NOT_TESTED`。
- [x] Android 页面提供明确的“一键应用到 Android 锁屏”入口；Web、iOS 或 Expo Go 缺少原生模块时不伪造成功。
- [x] Android AppWidget receiver、provider metadata 和布局源码存在；小组件只显示当前隐私投影后的内容。
- [x] CHANGE-004 本机通知继续作为动态提醒主路径；不承诺壁纸或小组件绕过系统锁屏隐私、通知和后台限制。
- [x] TypeScript、目标文件 lint、Web 导出通过；真实 Android development build、权限弹窗、壁纸效果和锁屏小组件显示单独标记 `NOT_TESTED`。

### CHANGE-005 实际验收证据

`pnpm check` 通过；目标文件 lint 通过；`pnpm test` 通过（42 项通过，1 项既有认证测试跳过）；Expo Web 导出成功并生成 `index.html`；Metro 返回 HTTP 200，API 服务正常监听；`android/` 目录不存在，CNG 边界保持。新增 `android-wallpaper.test.ts` 覆盖完成事项过滤及 TEXT/SYMBOL 隐私投影。

## CHANGE-006：iOS 锁屏图片、WidgetKit 共享投影与通知降级

**状态：已完成，Cloud checkpoint `e479857`；真实 iOS 设备验收未开始**

- [x] iOS 原生 Module 源码接收当前隐私投影，过滤已完成事项，生成高反差锁屏 PNG，并尝试保存到照片。
- [x] iOS 页面提供“生成 iOS 锁屏图并查看设置引导”入口，明确说明需要用户在照片/系统锁屏编辑器中手动设置。
- [x] WidgetKit Swift 源码骨架使用 TEXT、SYMBOL、TEXT_SYMBOL 同一投影规则；不把完成事项或隐藏字段写入投影。
- [x] CHANGE-004 本机通知继续作为准确时间提醒主路径；本阶段不把长期待办清单冒充 Live Activity。
- [x] `pnpm check`、目标文件 lint、`pnpm test`、Expo Web 导出和 Expo 公共配置解析通过。

### CHANGE-006 未测项

真实 iOS development build、Swift 编译、照片权限弹窗、照片写入结果、WidgetKit extension target/App Group/签名、锁屏小组件添加和实际显示均为 `NOT_TESTED`。Cloud Web/Expo Go 不替代这些验收。

## CHANGE-007：自定义图片、裁切、安全区与对比度保护

**状态：已完成，Cloud checkpoint `994b4c6`；真实相册权限与原生资源生命周期未测**

- [ ] 用户可以从背景区域打开系统图片选择器并取消返回；取消不改变当前背景。
- [ ] 选择成功后进入图片裁切流程；完成后自定义图片出现在背景列表并成为当前预览背景。
- [ ] 原生平台选择的图片复制到 App 文档目录；旧自定义文件被覆盖或清理，不依赖临时缓存文件长期存在。
- [ ] 自定义预览显示上下安全区提示，重要事项文字/符号位于高反差半透明面板中；四种内置背景不受影响。
- [ ] 用户可以移除自定义图片，设置恢复到第一张内置背景；图片权限拒绝或复制失败时显示中文恢复提示。
- [x] Cloud Web Preview 只验证共享设置、Web 降级、预览布局和打包；真实相册权限、原生裁切、文档目录复制和锁屏图片效果标记 `NOT_TESTED`。

### CHANGE-007 实际验收证据

`pnpm check` 通过；CHANGE-007 目标文件 lint 通过；`pnpm test` 通过（47 项通过，1 项既有认证测试跳过）；Expo Web 导出成功并生成 `index.html`；Expo 公共配置解析成功，包含 `expo-image-picker` 插件；Metro 8081 返回 HTTP 200，API 3000 已有服务返回 404 根路径响应。

## CHANGE-002 / v0.4：语音解析、重复事项与单手编辑体验

**状态：已完成（Cloud Preview 可运行；原生语音权限和系统能力未测）**

- [x] 语音入口使用 `expo-speech-recognition`，配置 Android/iOS 原生权限；点底部麦克风会打开编辑区并自动开始识别，编辑区也提供手动开始/停止。
- [x] 识别结果只回填可编辑草稿，不自动保存；语音权限拒绝、网络错误、无匹配或服务不可用时保留手动输入路径。
- [x] 识别“X月X日 X点X分 XXX事情”时，自动拆分到独立“发生日期”和“发生时刻”输入框；支持上午/下午/晚上、中文年月日和常见数字日期。
- [x] 只有时刻时，默认日期为当天；如果该时刻早于当前时刻，则默认到明天。只有日期时提示补充时刻；没有日期或时刻时不生成完整定时提醒，颜色保持绿色。
- [x] 符号目录按社交、工作、交通、学习、生活、休息、其他分类，覆盖约会、会议、赴宴、赶车、上课、考试、睡觉、电话、理发、银行、超市购物和买票等属性；符号显示在提醒事项文字前。
- [x] 支持 1–2 个汉字文字徽标作为 Emoji 不足时的 fallback，例如“关”；不加入收藏或最近使用符号。
- [x] 右侧圆形按钮仅执行完成动作；完成的普通事项从活动列表和锁屏预览移出，并可在完成反馈中撤销；每日事项完成当前实例后保留下一日规则。
- [x] 每日重复开关默认关闭；开启时必须填写具体时刻，否则阻止保存并给出提示。
- [x] 底部单手输入栏和编辑弹层均使用键盘避让，键盘打开时输入状态仍保持在可见区域；底部输入继续支持文字快速保存。
- [x] 内置淡雅背景扩展为四张，第四张为本地竖屏抽象纸纹图；预览和缩略图共同使用同一背景资源。
- [x] 事项数据、展示设置和语音识别草稿仍只在设备侧处理；没有新增自有账号、云同步或原始语音持久化。
- [x] `pnpm exec tsc --noEmit --pretty false`、`pnpm lint`、`pnpm test` 通过；当前测试为 34 项通过、1 项既有认证测试跳过；Metro 8081 返回 HTTP 200，API 3000 正常监听。

### CHANGE-002 原生边界

Cloud Preview 已验证 TypeScript、Expo Web 打包和业务纯函数；它不能证明真实 Android/iOS development build 中的麦克风权限、SFSpeechRecognizer、Android SpeechRecognizer、中文在线识别服务、系统输入法避让、通知、震动、Android 壁纸或 iOS WidgetKit。`app.config.ts` 已加入语音识别 config plugin 和权限文案，真实设备构建与权限回归留给后续原生阶段。

## CHANGE-008：输入解析、符号显示、编辑简化、键盘避让与 Android 接入

**状态：已完成，Cloud checkpoint `4355cd6`；真实 Android development build 与系统键盘布局未测**

- [x] 语音和文字输入共用解析器；支持 `11月21日 下午2点30分`、`明天上午8点半`，自动回填日期/时刻并清理事项文本。
- [x] 仅时刻输入保留日期为空并提示用户补充；仅日期输入保留时刻为空并提示；文本快速输入也写入现有日期/时刻字段。
- [x] 预置符号新数据保存 symbol id，旧 Emoji label 仍能显示；文字徽标支持 1–2 个汉字并显示在事项前。
- [x] 每日重复、标记重要、标记紧急合并为同一行纯文字按钮；移除星号/感叹号图标。
- [x] 底部快速输入在键盘出现时按系统键盘高度上移；编辑区仍使用 KeyboardAvoidingView。
- [x] 本地 Android Module 纳入依赖并能被 Expo 自动链接；一键应用只在原生明确返回 `APPLIED` 时提示成功，支持自定义文件背景，Widget 更新失败不误报壁纸失败。
- [x] `pnpm check`、目标文件 ESLint、`pnpm test`（48 passed，1 skipped）、Expo Web export（`INDEX_OK`）通过；根目录无 `android/`、`ios/`。

### CHANGE-008 未测项

真实 Android development build、`WallpaperManager.FLAG_LOCK` 权限与锁屏效果、AppWidget 展示、系统输入法在不同厂商设备上的避让，均为 `NOT_TESTED`。Cloud/Web/Expo Go 不替代设备验收。

## CHANGE-009：紧凑日期与时刻输入格式

**状态：已完成，Cloud checkpoint `9984bcd`；真实 Android/iOS development build 未测**

- [x] 日期编辑框默认显示并接受四位 `MMDD`，例如 `1117`；同时接受八位 `YYYYMMDD`，例如 `20261117`。
- [x] 时刻编辑框默认显示并接受四位 `HHmm`，例如 `0930`。
- [x] 语音/文字解析结果回填编辑区时使用紧凑格式；内部保存仍规范化为 `YYYY-MM-DD` 与 `HH:mm`。
- [x] 已有事项、通知、颜色阶段、每日提醒、隐私投影和原生模块契约保持兼容。
- [x] `pnpm check`、目标 lint、`pnpm test` 已通过；新增紧凑格式边界测试。

真实 Android/iOS development build、系统键盘和锁屏效果仍需设备验收，当前标记为 `NOT_TESTED`。

## Android 验收阶段：Cloud 检查与真机清单

**状态：Cloud 检查完成；真实 Android 设备验收未开始**

Cloud 已通过 TypeScript、全量测试、Android 目标 lint、Expo 配置解析、本地 Module 自动链接、原生权限/WallpaperManager/AppWidget 静态审计和 Metro 健康检查。真实设备的安装、权限、锁屏壁纸、小组件、通知声音/震动、输入法避让仍为 `NOT_TESTED`。

完整操作步骤、预期结果、证据要求和判定规则见 `docs/android-acceptance-report.md`。
