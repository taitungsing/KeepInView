# CHANGE-009：紧凑日期与时刻输入格式

## 基线

- **已确认规格**：`SPEC-lockscreen-reminder-wallpaper v0.7`
- **目标**：让本 App 面向当天或未来几天提醒的快速输入使用紧凑数字格式。
- **本次只做**：日期默认 `MMDD`、日期可选 `YYYYMMDD`、时刻 `HHmm`；编辑区显示/校验转换；语音解析结果回填显示；规则单测和回归。
- **必须保持**：内部 `occurDate` 继续保存为 `YYYY-MM-DD`，`occurTime` 继续保存为 `HH:mm`；已有通知、颜色阶段、每日提醒、隐私投影、背景和原生模块契约不变。
- **不在范围**：月历、长期日程、节假日、跨年日历浏览、云同步、数据迁移和新的日历功能。

## 实施内容

1. 日期规则接受内部规范化日期、四位 `MMDD` 和八位 `YYYYMMDD`；四位日期使用当前本地年份，八位日期使用输入年份。
2. 时刻规则接受内部规范化 `HH:mm` 和用户输入的四位 `HHmm`。
3. 编辑区将已有规范化数据显示为 `MMDD`/`YYYYMMDD` 与 `HHmm`，手动输入只保留数字并在保存时转回内部格式。
4. 语音/文字解析得到的规范化结果回填编辑区时使用紧凑格式。
5. 添加有效、无效、跨年和显示转换单元测试。

## 验收追踪

- **AC-009-01**：`1117` 显示并保存为当前年份的 `YYYY-11-17`。
- **AC-009-02**：`20271225` 显示并保存为 `2027-12-25`。
- **AC-009-03**：`0930` 显示并保存为 `09:30`。
- **AC-009-04**：语音“11月17日 上午9点30分 参加会议”回填日期 `1117`、时刻 `0930`、文本“参加会议”。
- **AC-009-05**：非法日期/时刻不伪造成功；已有提醒和内部规范化数据不被破坏。

## 回归与边界

- `pnpm check`
- 目标文件 ESLint
- `pnpm test`
- Expo Web export
- 真实 Android/iOS development build 不在本 Cloud 切片中，仍标记 `NOT_TESTED`。

## 实施结果

- 实施状态：已完成
- Cloud checkpoint：`9984bcd`
- `pnpm check`：PASS
- 目标文件 ESLint：PASS
- `pnpm test`：52 passed，1 skipped（既有认证测试）
- Expo Web export：PASS，生成 `index.html`
- Preview：Metro HTTP 200；API 根路径 HTTP 404，符合当前模板行为
- CNG 边界：根目录无 `android/`、`ios/`

## 未测项

真实 Android/iOS development build、系统键盘在不同厂商设备上的布局、锁屏壁纸和 WidgetKit 效果仍为 `NOT_TESTED`。
