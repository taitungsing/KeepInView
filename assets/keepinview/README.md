# KeepInView App Icon Package

本资源包包含 KeepInView「眼前锁屏提醒」第二版 Logo 的 iOS、Android 和 Google Play 常用图标规格。所有 PNG 均从同一张 1024×1024 母版高质量等比例缩放生成。

## iOS

`ios/AppIcon.appiconset` 包含 iPhone、iPad 和 App Store 所需的常用尺寸，并附带 `Contents.json`，可以直接复制到 Xcode 项目的 AppIcon.appiconset 中。

## Android

`android` 包含 `mipmap-mdpi`、`mipmap-hdpi`、`mipmap-xhdpi`、`mipmap-xxhdpi` 和 `mipmap-xxxhdpi`，对应 48、72、96、144、192 像素的 `ic_launcher.png`。

## Google Play

`google-play/KeepInView-512.png` 为 Google Play 常用 512×512 图标。

图标已经包含圆角藏青背景。导入 iOS 或 Android 项目时，不要再次叠加系统圆角遮罩。
