# CHANGE-004：本地通知、声音/震动与阈值重建

- 基线：`SPEC-lockscreen-reminder-wallpaper v0.4`，API-08 后续原生切片
- 状态：已完成，Cloud checkpoint `1b32e37`
- 目标关联：RULE-08、RULE-09、AC-11、TEST-07 至 TEST-13 中的本地通知部分

## 本次只做

1. 使用 Expo Notifications 实现本机定时通知，不把事项写入 Cloud 服务端。
2. 完整日期+时刻的单次事项调度一次性通知；每日事项预排接下来 30 个日历日的通知，完成当天实例时跳过当天剩余实例。
3. 增加全局“提醒通知、声音、震动”设置；声音/震动通过通知内容和 Android channel 表达，受系统权限、静音、勿扰、省电和厂商策略限制。
4. 新增、编辑日期/时刻、切换每日、完成、撤销完成、删除和设置变更后，取消本 App 已排程通知并重建。
5. 通知正文遵循全局隐私显示模式：文字模式不包含符号，符号模式不包含事项文字，全显模式包含两者。
6. 权限拒绝或通知 API 不可用时仍允许保存事项，并显示可恢复的提示。

## 允许修改范围

- `app.config.ts`、`package.json`、`pnpm-lock.yaml`
- `lib/reminder/notification-rules.ts`、`lib/reminder/notifications.ts` 及测试
- `lib/reminder/types.ts`、`lib/reminder/backgrounds.ts`
- `hooks/use-reminder-store.ts`
- `app/(tabs)/index.tsx`
- `TODO.md`、`plan.md`、本变更单

## 必须保持

- Expo Router / React Native / TypeScript / NativeWind starter 结构和既有 bundle 标识。
- 事项、设置、通知草稿和排程索引不写入产品服务端；不保存原始语音。
- 无完整日期+时刻的事项不生成单次声音/震动提醒；每日开关没有时刻时不能开启。
- 完成事项从当前活动列表和壁纸预览移除；每日事项只完成当前实例。
- 全局隐私模式继续控制通知正文，不能因通知而泄露被隐藏的字段。

## 不在范围

- Android WallpaperManager、锁屏组件、iOS WidgetKit 和锁屏图片导出。
- 自定义通知声音文件、账号、云同步、服务端调度和跨设备同步。
- 绕过系统通知权限、静音、Focus/勿扰、省电或厂商后台限制。
- 真实 Android/iOS development build 之外的原生设备通过结论。

## 完成定义

- `AC-14`：完整日期+时刻的活动事项可申请权限并排程本地通知；权限拒绝不阻塞保存。
- `AC-15`：编辑或删除时间字段后，旧通知被取消，新的未来通知被重建；完成后不再排程该事项。
- `AC-16`：每日事项为未来 30 个日历日生成排程；完成当天实例后跳过当天剩余排程，下一日继续。
- `AC-17`：声音、震动和总通知开关能影响后续排程；通知正文服从 TEXT/SYMBOL/TEXT_SYMBOL 隐私模式。
- `TEST-14` 至 `TEST-17`：纯函数测试通过；Cloud Web 只标记排程 API 为 NOT_TESTED，真实设备权限和系统展示诚实记录。

## 失败/回滚

通知权限拒绝、API 不可用、系统静音或后台策略限制时，保留事项和编辑路径，并提示用户检查系统通知设置。回滚只覆盖本变更涉及的通知模块、设置字段和 UI，不回滚 v0.4 事项模型及语音解析。

## 实际验证结果

`pnpm check` 通过；`pnpm test` 通过（39 项通过，1 项既有认证测试跳过）；CHANGE-004 目标文件 lint 通过；Expo Web 导出通过并生成 `index.html`；Metro 返回 HTTP 200，API 服务正常监听并返回模板根路径 404；`git diff --check` 通过。Web 导出仅证明共享代码可打包，Expo Notifications 在 Web 上会提示推送监听能力有限，属于预期平台差异。

完整仓库 `pnpm lint` 仍受 starter 中既有的认证 hook、主题 hook 和服务端 CORS lint 错误影响；本变更涉及文件的定向 lint 已通过，本轮未扩大范围修改这些既有问题。

真实 Android/iOS development build 的通知权限弹窗、声音、震动、锁屏通知可见性、系统静音/勿扰、省电和厂商后台策略仍为 `NOT_TESTED`，需要后续原生设备验收。
