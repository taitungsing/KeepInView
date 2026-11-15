# CHANGE-005 平台研究记录

Android 官方 `WallpaperManager.setStream(..., FLAG_LOCK)` 支持设置锁屏专用壁纸，但需要 `SET_WALLPAPER` 权限。Android AppWidget/Glance 需要 receiver、provider metadata 和 XML provider info；锁屏类别受系统版本、锁屏宿主和厂商策略影响。

Expo 官方文档说明，Expo Go 只能使用 SDK 内置原生库；自定义原生代码需要 development build。CNG 项目应保留本地 module/config plugin 源码，不提交生成的 `android/` 目录。

来源：
- https://developer.android.com/reference/android/app/WallpaperManager
- https://developer.android.com/develop/ui/compose/glance/create-app-widget
- https://docs.expo.dev/workflow/customizing/
- https://docs.expo.dev/develop/development-builds/introduction/
