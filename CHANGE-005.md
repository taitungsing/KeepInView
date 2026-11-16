# CHANGE-005：Android 壁纸与锁屏通知/组件适配

- 基线：`SPEC-lockscreen-reminder-wallpaper v0.4`
- 状态：已完成，Cloud checkpoint `1340ce2`；真实 Android 设备验收 `NOT_TESTED`
- 目标关联：Android 锁屏壁纸、通知隐私展示、锁屏小组件降级路径
- 官方能力依据：`WallpaperManager.FLAG_LOCK`、Android AppWidget provider、Expo development build/custom native code

## 本次只做

1. 增加 Android 原生适配器 `LockRemindAndroid`，接收当前隐私模式、事项文字/符号、时间和颜色阶段，使用 Android Canvas 生成锁屏图片并调用 `WallpaperManager.FLAG_LOCK`。
2. 增加 Android 一键入口；在非 Android 或 Expo Go/Web 没有原生模块时显示明确的不可用/需 development build 提示，不伪造成功。
3. 增加 Android AppWidget receiver、provider metadata 和简化锁屏/桌面小组件布局。小组件只显示当前投影后的内容，不直接读取 Cloud 数据。
4. 保留 CHANGE-004 的本机通知作为动态提醒主路径；壁纸和小组件属于视觉降级/补充路径，不能绕过系统通知和锁屏隐私设置。
5. 增加原生配置所需的 `SET_WALLPAPER` 权限和本地 Expo Module 资源，保持 CNG，不提交生成的 `android/` 目录。

## 允许修改范围

- `CHANGE-005.md`、`TODO.md`、`plan.md`
- `app.config.ts`
- `app/(tabs)/index.tsx`
- `lib/reminder/android-wallpaper.ts`
- `modules/lockremind-android/**`
- 相关单元测试和项目研究记录

## 必须保持

- Expo Router / React Native / TypeScript / NativeWind 固定技术栈和现有 bundle 标识。
- 事项、图片和壁纸内容不上传 Cloud；原生模块只接收当前设备传入的投影数据。
- 全局 TEXT、SYMBOL、TEXT_SYMBOL 隐私模式继续控制壁纸和小组件展示字段。
- 完成、删除和每日实例完成后的事项不得进入当前壁纸投影。
- Android 系统权限、锁屏通知可见性、厂商锁屏实现、系统裁切和后台刷新不被应用宣称可绕过。

## 不在范围

- iOS WidgetKit、iOS 锁屏图片导出或 iOS 原生模块。
- Expo Web/Expo Go 中真实设置 Android 壁纸或验证 Android 小组件。
- 自定义动态壁纸服务、云同步、账号和服务端图片渲染。
- 不经用户操作自动修改系统壁纸；本轮只响应明确点击“一键应用到 Android 锁屏”。

## 完成定义

- `AC-18`：Android 原生模块接收当前隐私投影并调用 `WallpaperManager.FLAG_LOCK`，失败时返回结构化状态。
- `AC-19`：Android manifest 声明 `SET_WALLPAPER`；小组件 receiver/provider/layout 源码存在且与当前投影字段一致。
- `AC-20`：Android 页面入口在原生模块可用时显示应用成功/失败反馈，在 Web/Expo Go 时显示 development build 提示。
- `AC-21`：纯 JS 投影测试、TypeScript 检查、Web 导出和目标文件 lint 通过；原生设备安装、权限弹窗、壁纸结果、小组件锁屏显示标记 `NOT_TESTED`。

## 失败/回滚

Android 权限拒绝、原生模块缺失、壁纸写入失败或小组件宿主不支持时，保留当前 App 和 CHANGE-004 通知能力，并提示用户继续使用通知/应用内预览。回滚只移除 CHANGE-005 的按钮、JS 适配器和 modules 目录，不回滚事项模型与通知调度。

## 参考

- Android WallpaperManager：https://developer.android.com/reference/android/app/WallpaperManager
- Android Glance/AppWidget：https://developer.android.com/develop/ui/compose/glance/create-app-widget
- Expo custom native code：https://docs.expo.dev/workflow/customizing/
- Expo development builds：https://docs.expo.dev/develop/development-builds/introduction/

## 实际验证结果

已完成本地 Expo Module 声明、`SET_WALLPAPER` 权限、`WallpaperManager.FLAG_LOCK` Canvas 渲染源码、AppWidget receiver/provider/layout、JS 隐私投影适配器和 Android 一键入口。`pnpm check` 通过；CHANGE-005 目标文件 lint 通过；`pnpm test` 通过（42 项通过，1 项既有认证测试跳过）；Expo Web 导出通过并生成 `index.html`；Metro 返回 HTTP 200，API 服务正常监听；未生成或提交 `android/` 目录。

Cloud Web/Expo Go 只能证明共享 JS 和降级提示可打包，不能证明 development build 中的 Kotlin 编译、Android 权限弹窗、WallpaperManager 写入、系统锁屏裁切、AppWidget 出现在锁屏或厂商后台刷新。因此上述原生结果均为 `NOT_TESTED`，下一阶段需要 Android development build 或真实设备验收。

## Android Cloud 验收补充

本轮在当前 Cloud Sandbox 完成了 `pnpm check`、`pnpm test`（52 passed，1 skipped）、Android 目标文件 lint、Expo 公共配置解析、Android 本地 Module 自动链接审计、原生权限/WallpaperManager/AppWidget 静态审计和 Metro 健康检查。结果均为 PASS（API 根路径 HTTP 404 为当前模板预期行为）。

由于当前可用设备只有 Cloud Sandbox 和 Windows 桌面，没有 Android 真机或 development build，安装、权限弹窗、实际锁屏壁纸、小组件、通知声音/震动和系统输入法避让继续保持 `NOT_TESTED`。逐步验收清单见 [`docs/android-acceptance-report.md`](docs/android-acceptance-report.md)。
