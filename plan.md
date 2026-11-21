# 锁屏提醒壁纸 App 实施计划

## 基线

- 产品规格：`SPEC-lockscreen-reminder-wallpaper v0.11`
- 实现环境：Manus Cloud Mobile
- 技术栈：Expo Router + React Native + TypeScript + NativeWind；后续按需接入 Android/iOS 原生适配
- 数据边界：事项、设置和本地资源优先存储在设备端；不创建 App 自有账号、不做事项云同步、不上传自定义图片；托管 starter 的服务层只保留模板能力，不作为产品事项数据源
- 当前切片：`CHANGE-013`

## 产品范围保留

事项文字、发生时间（可为空）、重要/紧急属性、代表符号、完成/删除；底部文字输入和在线语音识别入口；内置淡雅抽象简笔画背景和自定义图片；全局隐私显示模式；绿色/黄色/红色/灰色时间阶段；本地声音/震动提醒；Android 锁屏壁纸与通知/组件适配；iOS 锁屏图片导出、WidgetKit 和通知降级路径。

CHANGE-004 已实现本机通知的共享调度层、通知正文隐私投影、声音/震动设置和事项变更后的排程重建。CHANGE-005 增加 Android CNG 本地模块源码、WallpaperManager 锁屏适配器、AppWidget receiver/provider 和一键入口。CHANGE-006 增加 iOS 锁屏图片生成/照片保存源码、WidgetKit 投影骨架和手动设置引导；真实 iOS 权限、WidgetKit target、App Group、签名与锁屏显示仍只标记为设备未测。

## 实现架构

- `app/(tabs)/index.tsx`：默认事项列表首页，包含状态摘要、事项列表、底部快速输入和编辑弹层入口。
- `components/`：可复用的事项卡片、快速输入栏、背景预览和设置面板。
- `lib/reminder/`：纯函数领域逻辑：事项类型、颜色阶段计算、显示模式投影、内置背景定义。
- `lib/reminder/android-wallpaper.ts`：Android 原生模块边界；把活动事项转换为当前隐私模式下的文字、符号、时间和颜色投影，并处理 Web/Expo Go 缺失原生模块的降级状态。
- `modules/lockremind-android/`：CNG 本地 Expo Module；Android Canvas 生成锁屏 PNG，调用 `WallpaperManager.FLAG_LOCK`，并刷新轻量 AppWidget。生成的 `android/` 目录不提交。
- `lib/reminder/ios-lock-screen.ts`：iOS 原生边界；复用活动事项过滤、时间颜色和隐私模式投影，并在 Web/Android/Expo Go 缺少模块时返回降级状态。
- `modules/lockremind-ios/`：CNG 本地 Expo Module；Swift/UIKit 生成高反差锁屏图并尝试保存照片，另附 WidgetKit Swift 源码骨架。WidgetKit extension target 与 App Group 需要后续 iOS development build 配置。
- `lib/reminder/custom-background.ts`：自定义图片选择结果的本机文档目录持久化和清理；Web 仅保留当前会话 URI，不上传到服务端。
- `lib/reminder/backgrounds.ts`：将内置背景与自定义背景统一为同一预览资源契约，并为自定义图提供高反差默认前景色。
- `hooks/`：本机事项存储 hook，使用 `@react-native-async-storage/async-storage`，统一加载、保存、恢复和错误状态。
- `showOnLockScreen`：事项级锁屏同步开关；缺失旧字段默认开启，关闭不完成/不删除，只从通知、Android 壁纸、WidgetKit 和锁屏预览候选中移除。
- `DisplaySettings.lockScreenPosition`：本地全局锁屏内容位置偏好，允许 `TOP`、`CENTER`、`BOTTOM`，旧设置缺失或非法时回退 `CENTER`；首页预览与 Android Canvas 共用此字段。首页以三个极简按钮呈现，不再显示滑杆。
- `assets/`：启动图标和后续内置壁纸资源；当前切片的抽象背景用共享组件绘制，避免引入未验证的图像依赖。
- `app.config.ts`：保留 starter 生成的 appSlug、scheme、Android/iOS 标识，声明 `SET_WALLPAPER` 和 iOS 照片权限；原生实现通过本地 Expo Module 进入 development build。

## 设计方案

### 三个候选方向

1. **雾面纸张与细线手帐**（概率 0.07）：低饱和纸张、铅笔线条和轻微阴影，强调日常记录感。
2. **静谧夜航仪表**（概率 0.05）：深色背景、亮色状态点和克制的仪表盘层级，强调锁屏提醒的即时性。
3. **留白植物标本**（概率 0.08）：暖白留白、抽象植物线稿和柔和色块，强调淡雅、可靠、隐私友好。

选择 **静谧夜航仪表**，因为绿色/黄色/红色/灰色状态变化需要稳定、清晰的对比，同时可以让淡雅背景与高反差提醒文字共存。

### 核心原则

- **先看状态，再看细节**：顶部用少量状态数字和当前最紧迫色点建立视觉入口。
- **纸面上的高反差标记**：背景保持低饱和，事项文字使用近黑色或高亮色，状态色只用于时间和符号，不让装饰抢过事项。
- **单手、短路径**：底部输入栏固定在拇指可达区域；编辑通过底部弹层完成，减少页面跳转。
- **隐私默认克制**：锁屏模式明确显示“文字 / 符号 / 文字+符号”，预览始终反映真实显示策略。

### 色彩与排版

- 画布：`#F4F1EA` 暖雾白；深色仪表卡：`#1B2625`；主文字：`#17302D`；次文字：`#6C7770`。
- 状态：绿色 `#6FA77A`、黄色 `#C79C4A`、红色 `#C96857`、灰色 `#8D9591`。
- 重点操作使用深墨绿实心按钮；次要操作使用透明描边，避免页面变成按钮墙。
- 标题使用系统无衬线粗体，正文 15–16 px，辅助文字 12–13 px；编辑卡片、预览和 Android 壁纸统一采用状态色加粗外框符号、12 字提醒标题和下行元信息。

### 交互与动效

- 新增事项成功后以轻微上移和淡入进入列表；状态色更新使用短促淡化，不做持续动画。
- 编辑弹层从底部进入；删除需二次确认；完成使用轻触反馈（原生可用时）并降低卡片权重。
- 背景选择采用横向卡片带，选中项以深色描边和小勾标记，不隐藏当前预览。

## 阶段切片

1. `CHANGE-001`：核心事项列表、本机存储、颜色规则、隐私预览、内置背景选择。
2. `CHANGE-002`：事项编辑完整面板、时间选择、重要/紧急和代表符号编辑、完成/删除恢复路径。
3. `CHANGE-003`：在线语音识别入口、权限/网络/无匹配失败状态，识别结果可编辑后确认保存。
4. `CHANGE-004`：本地通知调度、声音/震动设置、阈值变更重建和系统权限反馈。
5. `CHANGE-005`：Android WallpaperManager、锁屏展示/通知适配器及真实应用结果状态；Cloud Web/Expo Go 只验证共享代码和降级提示。
6. `CHANGE-006`：iOS WidgetKit、通知、生成锁屏图及手动设置引导；补充原生构建验收。
7. `CHANGE-007`：自定义图片选择、裁切、安全区、对比度保护和本机资源生命周期；已完成。
8. `CHANGE-008`：跨平台回归、隐私说明、可访问性、错误恢复和 Android/iOS 构建交付；已完成。
9. `CHANGE-009`：面向当天或未来几天提醒的紧凑日期/时刻输入；日期默认 `MMDD`、可选 `YYYYMMDD`，时刻 `HHmm`，内部继续规范化保存。
10. `CHANGE-010`：根据 APK 真机反馈修复中文日期时刻清理、10 字短提醒、符号目录、锁屏同步开关、多事项预览、平台图标入口、键盘生命周期、自定义背景刷新和 Android Module 构建配置。
11. `CHANGE-011`：Pixel Android 反馈修复：预览标题栏深墨绿发布胶囊、状态数量/含义合并、Android 壁纸中部安全区单行布局（最多 10 条）、中文月日显示、Pixel 通知设置引导、2 秒语音停顿与实时中间结果、折叠符号分类、Emoji 面板、直接完成叉号和版本化自定义背景资源。
12. `CHANGE-012`：v0.10 Android 真机反馈：累计语音中间结果并回填日期/时刻、紧凑格式提示、取消固定 Emoji 面板、重做状态摘要、增加锁屏内容三档位置滑杆、固定显示 Pixel 系统通知入口、Android 两行大字卡片。
13. `CHANGE-013`：v0.11 统一三处提醒排版、12 字本地与展示上限、最新全文语音/手动重解析、默认日期顺延规则、系统 App 通知列表入口、centerCrop 原生背景和 Pixel Fold/Android 17 失败诊断。

## 本轮完成定义

- Cloud Preview 可加载事项列表首页，不再显示 starter Welcome 页面。
- 新增、完成、删除和重载后数据仍保存在本机 AsyncStorage；加载失败有可见恢复提示。
- 有时间事项按 `>24h / <=24h 且 >2h / <=2h / 到期` 显示绿/黄/红/灰；无时间事项为绿色；完成或删除不进入当前提醒列表。
- 预览可以在 TEXT、SYMBOL、TEXT_SYMBOL 三种模式间切换，并保持时间显示。
- 至少三种淡雅抽象背景可选，提醒文字/符号在预览中保持高反差。
- `pnpm check`、`pnpm lint` 与相关测试通过或明确记录未测项。
- 事项数据不写入服务端 API；原始语音、本地图片和事项文本不上传到产品后端。
- Android 原生壁纸按照设备显示尺寸创建 Bitmap，使用 centerCrop 绘制自定义背景；事项使用和首页预览一致的两行结构与状态色符号外框，静态壁纸的状态颜色在“发布”时按当前设备时间计算，发布异常必须返回失败原因。
- 自定义背景使用带时间戳的应用文档资源 URI；替换时切换到新 URI 后清理旧文件，避免同一路径图片缓存残留。
- `DisplaySettings.lockScreenPosition` 缺失/非法时回退 `CENTER`；首页预览和 Android 发布使用同一位置；Android 每条卡片使用两行布局，第一行放颜色外框符号和 12 字事项，第二行放日期、时刻及状态元信息，最多绘制 10 条并通过位置档位避开 Pixel 时钟与指纹区；Pixel Fold / Android 17 必须得到真实成功或明确失败。
