## CHANGE-010：v0.8 APK 反馈修复
**状态：已完成，Cloud checkpoint `ee9e7e4`；真实 Pixel APK 未回归**
- [x] 解析器清理“点钟/点半”等口语时间后缀，保留事项文本；保存统一截取前 10 个 Unicode 字符。
- [x] 日期与时刻输入旁增加 `MMDD`、`HHmm` 提示；编辑和快速输入保持单行短提醒布局。
- [x] 扩展场景符号目录，并支持自定义 Emoji/汉字徽标；预置符号保存、回显和原生投影使用可见 label。
- [x] 首页摘要合并为数量标题；预览最多显示 3 条，超过 3 条可打开完整预览弹层；状态点左置。
- [x] Android/Apple 平台入口改为紧凑图标；Android 本地 Expo Module 补齐 Gradle 配置并可被自动链接发现。
- [x] 编辑弹层在键盘打开时拦截返回，先收起键盘；右侧勾选改为 `showOnLockScreen` 锁屏同步开关，关闭不完成、不删除。
- [x] 自定义背景预览使用资源 key 刷新，删除/替换后不继续显示旧图片；旧事项缺失同步字段默认开启。
- [x] `pnpm check`、`pnpm test`（54 passed，1 skipped）、目标 ESLint、Expo Web 导出和 Metro/API 健康检查通过。
真实 Android development build、WallpaperManager 权限/锁屏效果、微信/谷歌输入法返回行为、系统相册与自定义图片生命周期仍标记 `NOT_TESTED`；当前截图中的“没有 Android 原生模块”来自旧 APK 或未纳入本地 Module 的构建，需用本次补齐 Gradle 配置后的新 APK 复测。

## CHANGE-011：v0.9 Pixel Android 反馈修复
**状态：代码实现完成；Cloud checkpoint `30235fc` 已保存；等待 Android development build 真机回归**
- [x] 预览标题栏接入深墨绿色“发布到壁纸”胶囊按钮；移除独占一行的 Android 图标入口。
- [x] 状态摘要合并为数量与含义：绿色 `>24h`、黄色 `≤24h`、红色 `≤2h`、灰色“到点”。
- [x] Android 原生 Canvas 事项下移到中部安全区，单行紧凑卡片最多 10 条；日期/时刻通过中文 `X月X日 HH:mm` 输出。
- [x] 增加 Pixel 锁屏通知设置引导，不修改其他应用的系统通知。
- [x] 语音识别开启中间结果、约 2 秒停顿参数和更多日期/星期/时段/广东“个字”解析；编辑区使用完整原始语句，存储层继续按锁屏规则截取前 10 个字符。
- [x] 符号按类别折叠，补充健身、还款、通用黑点；笑脸入口改为 Emoji 面板，汉字入口改为“字”。
- [x] 事项卡片用勾选同步开关 + 叉号完成动作；删除保留在编辑弹窗的二次确认路径。
- [x] 自定义背景切换到时间戳版本 URI，并在替换/删除时清理旧本地文件，避免旧 APK/同一路径缓存继续显示。
- [x] `pnpm check`、`pnpm test`（54 passed，1 skipped）、`pnpm lint`、`git diff --check` 通过；扩展中文口语样例已人工核对。
真实 Pixel APK、WallpaperManager 权限、锁屏占位冲突、第三方输入法的实际停顿行为和相册文件删除仍为 `NOT_TESTED`。

## CHANGE-012：v0.10 Android 真机反馈修复

**状态：代码实现完成；Cloud checkpoint `2fc62ea` 已保存；真实 Pixel APK 尚未回归**

- [x] 语音识别开启中间结果后，编辑框在说话过程中持续显示累计文本；短暂停顿后前文不消失；最终结果仍保留完整原句（代码完成，真机未测）。
- [x] 语音识别出的日期自动回填“发生日期”，时刻自动回填“发生时刻”；日期/时刻只被解析，不从事项文字中删除（解析样例和类型检查通过，真机未测）。
- [x] 日期标题紧邻显示“格式：MMDD”，时刻标题紧邻显示“格式：hhmm”，不再因两端对齐产生过大间隔。
- [x] 取消固定 12 个 Emoji 面板和笑脸扩展入口；代表符号仍按类别折叠选择；“其他”分类最后显示小黑圆点；“字”入口可填 1–2 个汉字徽标。
- [x] 状态摘要删除“状态·数量/含义”；四个状态数量使用较大字体，`>24h`、`≤24h`、`≤2h`、`到点`使用较小字体。
- [x] 锁屏预览下方可见“锁屏内容位置”滑杆和“上方 / 中间 / 下方”三个档位；选择后写入本机 DisplaySettings，刷新预览并影响下一次 Android 壁纸发布；旧设置缺失时默认中间。
- [x] Android 首页始终可见“系统锁屏通知设置”入口，弹窗包含逐 App 关闭锁屏通知和全部隐藏锁屏通知两条 Pixel 设置路径，并可打开系统设置。
- [x] Android 壁纸每条提醒改为两行高可读卡片：第一行显示状态点、隐私模式允许的符号/前 10 字事项，第二行显示 `X月X日 HH:mm`；减少右侧空白；位置档位影响事项组；最多保留 10 条（原生源码完成，真机未测）。
- [x] `pnpm check`、`pnpm test`（55 passed，1 skipped）、`pnpm lint`、Expo Web 导出和 `git diff --check` 通过；Android 原生构建待 Dashboard/development build。
- [ ] Cloud checkpoint 推送到 `origin/main`；真实 Pixel APK 安装、语音实时显示、系统设置跳转、壁纸字体与位置效果单独标记 `PASS/FAIL/NOT_TESTED`。

## CHANGE-014：v0.12 锁屏排序、动态状态与后台刷新

**状态：代码实施完成；`pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check`、Expo Web export PASS；Android 原生构建、Preview 截图和 Pixel Fold/Android 17 真机 NOT_TESTED**

- [x] 编辑列表保持输入顺序；锁屏预览和最终壁纸按当前时间排序，已到点及无完整时间事项置底。
- [x] 预览、JS payload 和原生 Canvas 按当前时间实时计算绿色、黄色、红色、灰色状态。
- [x] 放大原生符号、提醒文字和下行元信息，并保留屏幕边缘安全边距。
- [x] 增加排序说明，删除已废弃的语音结果重复提示。
- [x] 增加 Android AlarmManager 后台刷新调度、SharedPreferences payload 缓存和开机恢复接收器。
- [x] 后台刷新按发生前 24 小时、前 2 小时、到点安排；关闭锁屏同步、完成或删除后由最新 payload 取消旧计划。
- [x] 更新 `schema.md`：本轮不新增产品事项 key、字段、数据库表或云端写入；调度缓存属于设备本地运行状态。
- [ ] Android Kotlin/Gradle 编译、Android development build、Pixel Fold/Android 17 真机与其他厂商设备兼容性验证。

## CHANGE-015：v0.13 默认闹钟符号与 Android 壁纸排版

**状态：代码实施完成；`pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check`、Expo Web export PASS；APK 构建 FAIL（Sandbox 无 Android SDK/adb）；真机 NOT_TESTED**

- [x] 首页快速输入、右上角语音新建和编辑弹窗新建统一默认使用其他分类的 alarm 符号。
- [x] 旧数据缺少 `symbolId` 或 `symbolValue` 时迁移为 `emoji/alarm`；已有明确 dot 或其他符号保持不变。
- [x] Android 原生壁纸实际增大符号框、符号字号、主文字字号、下行元信息字号、卡片高度、行距、描边和左右安全边距。
- [x] 增加默认符号映射回归测试；全量测试 64 passed、1 skipped。
- [x] 尝试 Expo Android release 构建；prebuild 成功，但因 `ANDROID_HOME`/`ANDROID_SDK_ROOT` 和 `adb` 缺失无法生成 APK，临时 android 目录已清理。
- [ ] 新 APK 安装到 Pixel Fold / Android 17，验证真实锁屏排版与默认符号。

## CHANGE-013：v0.11 统一显示、语音重解析与 Android 壁纸兼容

**状态：代码实现完成；规格 `SPEC-lockscreen-reminder-wallpaper v0.11` 已确认；真实 Pixel Fold / Android 17 尚未回归**

- [x] 编辑提醒卡片、锁屏预览和最终 Android 壁纸统一使用状态色加粗外框代表符号；提醒文字最多 12 个 Unicode 字符；下行统一显示日期、时刻、每日、紧急、重要、到点信息；去掉提醒行状态小圆点和编辑卡片重要/紧急彩色胶囊。
- [x] 首页状态摘要合并为一行，保留较大的实心小圆点；数量字号大于 `>24hr`、`≤24hr`、`≤2hr`、`到点` 含义字号；去掉锁屏预览“安全区预览”文字；发布按钮字号加大并适当上移。
- [x] 锁屏内容位置和锁屏显示方式移动到编辑提醒之前，位置只显示上方/中间/下方三个极简按钮；背景图片选择之后显示通用 Android 系统锁屏通知设置卡片；按钮打开 App 通知列表，文案为“打开本机应用通知”。
- [x] 语音、本机嵌入语音和手动输入均以输入框最新完整文字重新解析日期/时刻；删除日期或时刻文字同步清理旧值；无日期默认当天，已过去时刻顺延明天；编辑提示压缩为一行；日期/时刻示例使用当前日期和当前时间后两小时整点。
- [x] 首页快速输入箭头直接提交不进入编辑页；无指定符号时使用“其他”分类中的闹钟符号。
- [x] Android 自定义背景采用 centerCrop；原生壁纸按设备显示尺寸生成并对 URI、Bitmap、WallpaperManager 异常提供明确失败反馈；失效自定义 URI 会降级到内置背景；Pixel Fold / Android 17 真机尚未测试。
- [x] `pnpm check`、`pnpm test`、`pnpm lint`、`git diff --check`、Expo Web export 通过；Preview/Android development build/Pixel Fold 真机分别记录为 `NOT_TESTED` 或待真机验收。

## CHANGE-016：v0.14 Android 排版、应用通知入口与 KeepInView 图标
**状态：代码实施完成；规格 `SPEC-lockscreen-reminder-wallpaper v0.14` 已确认；源码/Web 检查 PASS；APK/真机 NOT_TESTED**
- [x] Android TOP 档位调整为约 26% 高度，目标相对旧版向下约 96px。
- [x] Android 原生主文字调整为 46f；符号框约 112f；符号字号约 56f；卡片高度 176f；行距 194f；内容右移 36f。
- [x] 系统通知按钮改名为“一键进入：应用通知”，优先打开所有 App 的应用通知列表，失败回退通知总页；不进入本 App 通知详情。
- [x] 使用 KeepInView 1024px 主图标，并归档用户提供的 Android 多密度、Google Play 和 iOS 图标资源。
- [x] 移除旧 adaptiveIcon 配置，避免旧图标图层覆盖新图标。
- [x] `pnpm check`、`pnpm test`（64 passed、1 skipped）、`pnpm lint`、`git diff --check`、Expo Web export。
- [x] Expo public config 解析和 Android prebuild 通过；生成工程后已清理临时 `android/` 目录。
- [ ] Android APK 构建、Pixel Fold/Android 17 的应用通知入口和锁屏排版真机验证；Sandbox 若缺少 SDK/adb 则保留真实阻塞记录。

## CHANGE-017：v0.15 Android 锁屏适配、中文识别、弹窗与透明图标
**状态：代码实施完成；自动检查 PASS；Android APK/Pixel Fold 真机 NOT_TESTED**
- [x] Android 锁屏绘制改为依据当前窗口实际尺寸动态适配，卡片内容整体上下居中；锁屏标题改为 `眼前X件事` 并按背景明暗自动选择标题颜色。
- [x] Pixel Fold 外屏风险修复：不再以资源显示尺寸覆盖当前窗口尺寸；卡片、符号、主文字和元信息按可用宽度收缩，白色卡片文字保持可读。
- [x] 繁体中文日期/时刻等价词规范化并回填现有日期/时刻字段；新增繁体解析回归用例，未改变提醒数据结构。
- [x] 发布成功弹窗改为 `已发布到壁纸` 并简化正文；删除确认弹窗改为 `删除这条提醒？`，按钮并列为 `确认删除`、`取消`；移除完成/撤销完成流程。
- [x] 增加 `一键进入：锁屏界面上的通知`，并调整两条锁屏通知路径标题；两条入口均保留系统通知总页回退。
- [x] 启动图标和 App 图标切换到外围透明的新 KeepInView Logo；恢复 `pnpm android/ios` 原生运行和 `pnpm preview` Expo 预览双入口。
- [x] `pnpm check`、`pnpm test`（65 passed、1 skipped）、`pnpm lint`、`git diff --check`、Expo Web export、Expo Android prebuild 通过。
- [ ] APK 构建、Pixel Fold Android 17 内屏/外屏、其他宽高比设备、真实 Intent 落点和锁屏实际视觉效果；当前 Sandbox 无 Android SDK/adb。

## CHANGE-018：v0.16 纯色背景、全局多语言与 Android Release 瘦身
**状态：实施完成；源码与自动检查 PASS；Android APK/真机 NOT_TESTED（Sandbox 无 Android SDK/adb）**

- [x] 四张默认背景更新为雾蓝 `#9DB0BE`、烟粉 `#D4B0B5`、豆绿 `#9CAF88`、冷咖 `#B5A89C`，JS 预览和 Android 原生绘制均使用纯色，默认背景不再绘制旧抽象线条。
- [x] 首页品牌更新为 `KEEP IN VIEW`；有提醒时显示“眼前X件事”；背景区域改为“背景图片”和“X张背景图片”。
- [x] Android 通知设置卡片标题、两段编号说明及段后快捷按钮保留并接入多语言资源。
- [x] App 自有文字接入简体中文、繁体中文、英文，其他语言回退英文；用户提醒内容保持原文。
- [x] Release 保留 `armeabi-v7a + arm64-v8a`，增加代码压缩和资源压缩配置；未切换 AAB。
- [x] `pnpm check`、`pnpm test`（65 passed、1 skipped）、`pnpm lint`、`git diff --check`、Expo Web export、Expo public config：PASS。
- [ ] Android APK 构建、APK 体积实测、Android 真机语言切换、通知弹窗视觉和锁屏纯色效果：`NOT_TESTED`，当前环境缺少 Android SDK/adb。

## CHANGE-019：v0.17 背景切换、午夜解析、图片兼容与语言刷新
**状态：代码实施完成；源码检查 PASS；Android APK/真机 NOT_TESTED（Sandbox 无 Android SDK/adb）**
- [x] 预设背景选中时忽略保留的自定义 URI；自定义图片仍可再次选回并发布。
- [x] “今天晚上/夜里/午夜12点”解析为次日 `0000`；“今天中午12点”保持当天 `1200`。
- [x] 图片选择改用标准媒体库权限请求、单图选择并关闭易导致厂商失败的裁剪流程；校验图片 MIME 类型。
- [x] 锁屏预览右侧显示“位置 · 显示方式”。
- [x] “通知设置”改为“锁屏通知设置”，两个快捷按钮统一颜色。
- [x] 本地化按系统 locale 在启动和回到前台时刷新。
- [x] 新增背景 payload 与午夜解析回归测试；当前测试 69 passed、1 skipped。
- [x] `pnpm lint`、Expo Web export、Expo public config、`git diff --check`：PASS。
- [ ] Android APK、APK 体积、不同厂商图片选择器、真机语言切换和锁屏发布：待环境与设备验证；当前标记 `NOT_TESTED`。


## CHANGE-020：v0.18 夜间、午夜与凌晨口语时间解析
**状态：代码实施完成；自动化验收 PASS；Android APK/真机语音输入 NOT_TESTED（Sandbox 无 Android SDK/adb）**

- [x] `今晚/明晚`及任意已识别日期 X 的晚间午夜表达按 X+1 天处理。
- [x] `深夜/半夜/午夜0点Y`按 X+1 天的 `00Y` 处理。
- [x] `凌晨0点Y`和`凌晨1–11点Y`保持 X 当天，不额外顺延。
- [x] 保留“半”、明确分钟和“个字”的分钟结果。
- [x] 修复“3天后的”等相对日期表达在事项文字中残留“的”。
- [x] `pnpm check`、`pnpm test`（73 passed、1 skipped）、`pnpm lint`、`git diff --check`：PASS。
- [ ] Android APK 构建、真机语音输入和不同设备自然语言回归：待具备 Android SDK/adb 与测试设备后验证。
