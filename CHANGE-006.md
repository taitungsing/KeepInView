# CHANGE-006：iOS 锁屏图片、WidgetKit 共享投影与通知降级

- 基线：`SPEC-lockscreen-reminder-wallpaper v0.4`
- 状态：已完成，Cloud checkpoint `e479857`；真实 iOS 设备验收 `NOT_TESTED`
- 目标关联：iOS 锁屏图片降级、锁屏小组件共享投影、通知主路径
- 官方能力依据：Apple WidgetKit Lock Screen、UserNotifications、Live Activities 设计边界

## 本次只做

1. 增加 iOS 原生模块 `LockRemindIos`：按当前隐私模式生成高反差锁屏图片，并保存到系统照片，供用户手动设置为锁屏背景。
2. 增加 iOS JS 适配器，复用活动事项过滤、时间颜色和 TEXT/SYMBOL/TEXT_SYMBOL 投影；在非 iOS 或缺少原生模块时返回明确降级状态。
3. 增加 iOS 页面入口和手动设置引导，说明“生成图片 → 打开照片 → 设为锁定屏幕”的步骤；不宣称 App 可以绕过系统设置。
4. 增加 WidgetKit Swift 源码骨架，使用同一隐私投影模型；WidgetKit target、App Group、真实锁屏小组件展示留给 iOS development build 验收。
5. 保留 CHANGE-004 本机通知作为准确时间提醒主路径；不把 Live Activities 当作长期待办列表，避免超出其适合短中时长任务的边界。

## 允许修改范围

- `CHANGE-006.md`、`TODO.md`、`plan.md`
- `app.config.ts`
- `app/(tabs)/index.tsx`
- `lib/reminder/ios-lock-screen.ts` 及相关单元测试
- `modules/lockremind-ios/**`
- 相关研究记录

## 必须保持

- Expo Router / React Native / TypeScript / NativeWind 固定技术栈和 bundle 标识。
- 事项、图片和壁纸内容不上传 Cloud；原生模块只接收当前设备传入的投影数据。
- TEXT、SYMBOL、TEXT_SYMBOL 继续控制图片和小组件展示字段。
- 完成、删除和每日实例完成后的事项不得进入 iOS 投影。
- 通知权限、照片权限、WidgetKit 添加/刷新、系统锁屏设置和隐私显示由系统控制，不被应用宣称可以绕过。

## 不在范围

- 真实 iOS development build、WidgetKit target 自动接入、App Group 签名和锁屏组件设备验收。
- iOS Live Activity 的长期事项列表；如未来需要短时活动追踪，另行设计 CHANGE。
- 云同步、账号、远程推送和服务端图片渲染。

## 完成定义

- `AC-22`：iOS 原生图片生成适配器接收当前隐私投影，过滤已完成事项，并在原生环境中请求/使用照片写入能力；失败返回结构化状态。
- `AC-23`：iOS 页面提供生成锁屏图片和手动设置说明；Web/Android/Expo Go 缺少原生模块时不伪造成功。
- `AC-24`：WidgetKit 源码骨架使用同一隐私投影字段，TEXT/SYMBOL 模式不泄露被隐藏字段。
- `AC-25`：纯 JS 投影测试、TypeScript 检查、Web 导出和目标文件 lint 通过；真实 iOS development build、照片权限、图片落库和 WidgetKit 锁屏显示标记 `NOT_TESTED`。

## 失败/回滚

照片权限拒绝、原生模块缺失或图片生成失败时，保留当前 App 和 CHANGE-004 通知能力，并显示手动重试/系统设置提示。回滚只移除 CHANGE-006 的入口、JS 适配器和 iOS modules 源码，不回滚事项模型与通知调度。

## 参考

- [Apple WidgetKit](https://developer.apple.com/documentation/widgetkit)
- [Apple Lock Screen widget location](https://developer.apple.com/documentation/widgetkit/widgetlocation/lockscreen)
- [Apple asking permission to use notifications](https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications)
- [Apple Live Activities HIG](https://developer.apple.com/design/human-interface-guidelines/live-activities)

## 实际验证结果

已完成 iOS JS 隐私投影适配器、锁屏图片生成原生源码、WidgetKit Swift 源码骨架、照片权限说明和页面手动设置引导。`pnpm check` 通过；目标文件 lint 通过；`pnpm test` 通过（45 项通过，1 项既有认证测试跳过）；Expo Web 导出通过并生成 `index.html`；Expo 公共配置解析成功，iOS bundle identifier 和照片权限说明均存在。

真实 iOS development build、Swift 编译、照片权限弹窗、照片写入结果、WidgetKit extension target/App Group/签名、锁屏小组件添加和实际显示均为 `NOT_TESTED`。当前 WidgetKit 文件是可审阅的 Swift 源码骨架，尚未宣称已被 Xcode target 自动接入。
