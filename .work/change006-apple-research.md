# CHANGE-006 Apple 能力研究

- WidgetKit 总览：https://developer.apple.com/documentation/widgetkit
  - WidgetKit 支持 Widgets、Live Activities 和 Controls；Widget 可出现在 iPhone Lock Screen。
- Lock Screen location：https://developer.apple.com/documentation/widgetkit/widgetlocation/lockscreen
  - `WidgetLocation.lockScreen` 表示 Widget 出现在锁屏；页面标注 iOS/iPadOS 17+。
- 通知权限：https://developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications
  - 本地通知需要用户授权；应在有上下文时请求，并在排程前检查授权状态，因为用户可以随时修改设置。
- Live Activities HIG：https://developer.apple.com/design/human-interface-guidelines/live-activities
  - 适合有明确开始/结束时间、短到中等时长的活动；不应暴露敏感内容；不适合把长期待办清单当作持续 Live Activity。

实现边界：本轮生成共享 JS 投影、iOS 原生锁屏图生成/照片保存源码、WidgetKit Swift 源码骨架和手动设置引导。真实 WidgetKit target/App Group/签名、照片权限和锁屏显示必须在 iOS development build 中单独验收。
