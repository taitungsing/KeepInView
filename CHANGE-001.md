# CHANGE-001：核心事项列表与隐私预览

- 基线：`SPEC-lockscreen-reminder-wallpaper v0.3`
- 目标关联：US-01、US-03、US-04、US-05、US-06；UC-01、UC-02、UC-03；ST-01、ST-04；PAGE-01、PAGE-04、PAGE-06；DATA-01、DATA-02；RULE-01、RULE-02、RULE-03。

## 本次只做

1. 用真实事项列表替换 starter 页面。
2. 建立 TodoItem 和 DisplaySettings 的共享 TypeScript 类型。
3. 用纯函数实现颜色阶段和隐私显示投影。
4. 用 AsyncStorage 完成本机事项/设置保存、加载、恢复和错误提示。
5. 实现底部快速文字输入、保存、完成、删除。
6. 实现三种显示模式和至少三种淡雅抽象背景的实时预览。

## 允许修改范围

- `app/(tabs)/index.tsx`、`app/(tabs)/_layout.tsx`
- `components/`
- 新增 `lib/reminder/`、`hooks/`
- `constants/`、`assets/images/` 中与品牌/首轮展示直接相关的文件
- `plan.md`、`TODO.md`、本变更单

## 必须保持

- Expo Router / React Native / TypeScript / NativeWind starter 结构。
- `app.config.ts` 中生成的 appSlug、scheme、Android package 和 iOS bundle ID。
- 本机保存边界：不把事项文本、设置和本地资源发送到 Cloud 服务端。
- v0.2 已确认的平台降级方案；本轮只实现共享预览，不声称已经调用系统锁屏 API。
- 事项颜色边界使用 `<=`，到期为灰色，无时间为绿色。

## 不在范围

- 在线语音识别、麦克风/语音权限和音频上传。
- 本地通知真实调度、声音/震动和通知权限。
- Android WallpaperManager、锁屏 Widget、iOS WidgetKit、图片导出/系统引导。
- 自定义图片选择、云同步、账号、服务端事项 API。

## 完成定义

- `AC-01`：默认首页是事项列表，底部可保存非空文字事项。
- `AC-02`：完成/删除后当前提醒列表不再显示该事项。
- `AC-03`：刷新/重启后事项和展示设置仍可恢复；加载失败有重试路径。
- `AC-04`：颜色阶段按 RULE-01 显示绿/黄/红/灰，边界可观察。
- `AC-05`：三种隐私模式只显示允许字段，并始终显示具体时间。
- `AC-06`：至少三种淡雅抽象背景可选，文字/符号保持高反差。
- `AC-07`：类型检查和 lint 通过；原生能力未测项在交付报告中明确列出。

## 回归与失败/回滚

- 回归：starter 根布局、路由、SafeArea、Cloud Preview 8081 和 API 3000 进程不被破坏。
- 失败处理：若本机加载失败，保留内存中的当前编辑内容并提供重试；若某一背景资源失败，继续使用当前背景。
- 回滚：只回滚本变更涉及的页面、组件、领域逻辑和本机存储代码，不覆盖 starter 生成的身份配置。

## 实际改动

首页已替换为“留在眼前的事”事项工作台；新增 `TodoItem`、`DisplaySettings`、颜色阶段和隐私投影领域逻辑；新增 AsyncStorage 存储 hook、事项卡片、锁屏预览和编辑底部弹层；加入三种托管背景资源引用；替换 starter 启动图、splash、Android 自适应图标和 favicon；保留 starter 生成的 bundle 标识与路由根布局。

## 实际验收

| ID | 结果 | 证据 |
|---|---|---|
| AC-01 | PASS | 首页源码已替换；Metro 8081 返回 HTTP 200；底部输入和非空校验已实现 |
| AC-02 | PASS | 完成/删除状态在 store 中从 `activeItems` 过滤；交互入口已接入 |
| AC-03 | PASS（代码级） | AsyncStorage 加载/保存/重试路径已实现；真实手机持久化回归 NOT_TESTED |
| AC-04 | PASS | `rules.test.ts` 覆盖 24 小时、2 小时、到期和无时间边界；测试通过 |
| AC-05 | PASS | 三种 display mode 和 `getDisplayProjection` 已实现；测试通过 |
| AC-06 | PASS（Preview 资源） | 三种淡雅背景可选，预览通过低饱和底色和深色/浅色文字策略保持对比 |
| AC-07 | PASS | TypeScript、lint、Vitest 均通过 |

## NOT_TESTED / 风险

当前未在真实 Android/iOS 设备上验证麦克风、在线语音识别、本地通知声音/震动、WallpaperManager、WidgetKit、图片导出和原生权限。生成背景目前使用 Cloud Managed Storage 稳定路径，真实设备离线缓存和打包内置资源留到后续资源切片处理。
