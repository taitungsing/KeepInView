# CHANGE-002：语音解析、重复事项与单手编辑体验

- 基线：`SPEC-lockscreen-reminder-wallpaper v0.4`
- 状态：已完成（Cloud Preview 可运行；真实原生权限未测）
- 目标关联：US-07、US-08、US-09、US-10、US-11、US-12；UC-07 至 UC-11；ST-07 至 ST-09；PAGE-01 至 PAGE-03；DATA-07 至 DATA-09；RULE-07 至 RULE-10；AC-07 至 AC-13。

## 本次只做

1. 引入 Expo 兼容的系统语音识别适配器：Android SpeechRecognizer、iOS SFSpeechRecognizer、Web SpeechRecognition；识别结果只回填编辑草稿，不自动保存。
2. 将事项模型升级为独立 `occurDate` / `occurTime`，支持仅时刻时按当天/明天规则默认日期，并保留手动修正路径。
3. 扩展 Emoji 语义符号选择，并提供 1–2 个汉字文字徽标 fallback。
4. 将列表右侧单一按钮实现为完成动作；每日事项完成当前实例后保留下一日重复规则。
5. 增加每日开关，开启时要求有具体时刻。
6. 使用 KeyboardAvoidingView 和键盘事件让底部输入栏在键盘上方保持可见。
7. 将内置背景扩展到 4 张，并同步预览与选择器。

## 允许修改范围

- `app/(tabs)/index.tsx`
- `components/reminder-card.tsx`
- `components/edit-reminder-sheet.tsx`
- `components/reminder-preview.tsx`
- `hooks/use-reminder-store.ts`
- `lib/reminder/types.ts`、`rules.ts`、`backgrounds.ts`，以及新增语音解析模块和测试
- `app.config.ts`、`package.json`、`pnpm-lock.yaml`
- `TODO.md`、`plan.md`、本变更单

## 必须保持

- Expo Router / React Native / TypeScript / NativeWind starter 结构和既有 bundle 标识。
- 事项、设置和识别草稿不写入产品服务端；原始语音不持久化。
- 右侧完成动作与隐私显示模式分离；当前版本不新增“暂时隐藏但未完成”状态。
- 全局隐私模式仍为 TEXT、SYMBOL、TEXT_SYMBOL，具体时间在预览中始终保留。
- v0.3 颜色规则的 `>24h / <=24h 且 >2h / <=2h / 到期` 边界。

## 不在范围

- Android WallpaperManager、Android 锁屏组件、iOS WidgetKit、真实本地通知声音/震动调度。
- 自定义图片上传、云同步、账号和服务端事项 API。
- 收藏/最近使用符号。
- 公开发布和真实设备构建交付；设备原生权限将标记为 NOT_TESTED，除非当前环境提供真实构建验证。

## 完成定义

- `AC-07` / `AC-08`：语音结果可编辑回填；仅时刻按当前/明天规则填日期。
- `AC-09`：Emoji 或 1–2 汉字徽标可保存并显示在文字前。
- `AC-10`：右侧完成按钮移出活动列表和预览；每日事项只结束当前实例。
- `AC-11`：无时刻不能开启每日开关；有时刻时重复字段可保存。
- `AC-12`：键盘打开时底部输入区保持在可见区域。
- `AC-13`：可选择 4 张淡雅背景，预览保持高反差。
- `TEST-07` 至 `TEST-13`：解析、边界、字段校验、状态转换和既有规则回归通过或诚实标记未测。

## 回归与失败/回滚

- 回归：`pnpm check`、`pnpm lint`、`pnpm test`、Metro 8081、API 3000。
- 语音权限拒绝、无网络、无匹配和服务失败必须回到手动输入，不自动保存。
- 若原生模块只能在 development build 使用，Cloud Web Preview 必须显示明确的不可用/手动输入提示，不得伪造已识别。
- 回滚只覆盖本变更涉及的领域模型、组件、语音适配和依赖，不覆盖 v0.3 已交付的品牌与项目身份。

## 实际完成证据

`pnpm exec tsc --noEmit --pretty false`、`pnpm lint` 和 `pnpm test` 均通过；测试结果为 34 项通过、1 项既有认证测试跳过。Metro 8081 已返回 HTTP 200，API 3000 正常监听。Expo 公共配置解析结果包含 `expo-speech-recognition` 插件，并自动注入 iOS 麦克风与语音识别权限文案。

Cloud Preview 只验证 Web 打包与业务纯函数，不能替代 Android/iOS development build。真实设备上的权限弹窗、中文系统识别服务、输入法避让、通知声音/震动以及锁屏原生能力仍由 CHANGE-004 至 CHANGE-008 继续验收。
