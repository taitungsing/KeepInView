import { useEffect, useMemo, useState } from "react";
import { AppState, NativeModules } from "react-native";

type Language = "zh-CN" | "zh-TW" | "en";

type MessageKey =
  | "brand" | "countTitle" | "emptyTitle" | "backgroundImages" | "backgroundCount"
  | "notificationSettings" | "editReminder" | "newReminder" | "adjustReminder"
  | "publish" | "publishing" | "published" | "publishFailed" | "ok" | "cancel" | "confirmDelete"
  | "deleteReminder" | "deleteReminderBody" | "lockScreenPreview" | "allSyncedItems"
  | "lockScreenPosition" | "lockScreenPositionHint" | "lockScreenMode" | "lockScreenModeHint"
  | "top" | "center" | "bottom" | "all" | "text" | "symbol" | "backgroundHint" | "sortHint" | "myImage" | "operationHint"
  | "chooseImage" | "processingImage" | "imageCropHint" | "removeCustomImage"
  | "localNotifications" | "localNotificationsHint" | "sound" | "vibration"
  | "systemNotificationHint" | "openNotificationGuide" | "quickPlaceholder" | "localOnly"
  | "writeOne" | "reload" | "noActiveReminders" | "noReminderHint" | "createReminder"
  | "occurDate" | "occurTime" | "formatDate" | "formatTime" | "dateTimeHint"
  | "daily" | "markImportant" | "markedImportant" | "markUrgent" | "markedUrgent"
  | "symbolLabel" | "listening" | "speechHint" | "saveReminder" | "deleteThisReminder"
  | "closeEditor" | "selectSymbol" | "badgePlaceholder" | "badgeRule" | "saveCheck"
  | "notificationGuideTitle" | "notificationGuideSubtitle" | "specificAppTitle" | "allLockScreenTitle" | "moreItems"
  | "stepOpenSettings" | "stepNotifications" | "stepAppNotifications" | "stepChooseApp" | "stepDisableApp"
  | "stepLockScreen" | "stepDisableLockScreen" | "openAppNotifications" | "openLockScreenNotifications"
  | "appNotificationFallback" | "lockScreenNotificationFallback" | "voiceStart" | "voiceStop"
  | "permissionPhoto" | "customBackgroundSaved" | "imageUnavailable" | "customBackgroundRemoved" | "syncedLockScreen" | "unsyncedLockScreen" | "notificationPermissionDenied" | "notificationScheduleFailed" | "wallpaperRefreshFailed" | "localDataUnavailable" | "speechNoMatch" | "speechPermissionDenied" | "speechNetworkError" | "speechUnavailable" | "speechPermissionNeeded"
  | "reminderSaved" | "reminderUpdated" | "saveReminderFirst" | "savedWithDateTime" | "loading";

const messages: Record<Language, Record<MessageKey, string>> = {
  "zh-CN": {
    brand: "KEEP IN VIEW", countTitle: "眼前{count}件事", emptyTitle: "留在眼前的事", backgroundImages: "背景图片", backgroundCount: "{count}张背景图片",
    notificationSettings: "锁屏通知设置", editReminder: "编辑提醒", newReminder: "留下一件要记得的事", adjustReminder: "调整这件事", publish: "发布到壁纸", publishing: "发布中…", published: "已发布到壁纸", publishFailed: "发布失败", ok: "知道了", cancel: "取消", confirmDelete: "确认删除", deleteReminder: "删除这条提醒？", deleteReminderBody: "删除后不会再出现在当前锁屏预览，也不会触发后续提醒。", lockScreenPreview: "锁屏预览", allSyncedItems: "全部 {count} 件同步事项",
    lockScreenPosition: "锁屏内容位置", lockScreenPositionHint: "避开时钟、天气和底部指纹区", lockScreenMode: "锁屏显示方式", lockScreenModeHint: "时间始终显示，内容由你决定", top: "上方", center: "中间", bottom: "下方", all: "全显", text: "文字", symbol: "符号", backgroundHint: "淡一点，让提醒更清楚", sortHint: "锁屏提醒按发生时间排序，临近事项优先，到点事项置底", myImage: "我的图片", operationHint: "操作提示", chooseImage: "从本机选择图片", processingImage: "正在处理图片…", imageCropHint: "保持图片比例铺满屏幕，边缘可能会裁切", removeCustomImage: "移除自定义图片",
    localNotifications: "本机提醒通知", localNotificationsHint: "只在事项有完整日期和时刻时排程，不上传提醒内容。", sound: "声音", vibration: "震动", systemNotificationHint: "自行选择需要关闭锁屏通知的 App，为提醒预留清晰位置", openNotificationGuide: "打开通知设置引导", quickPlaceholder: "写下现在不能忘的事…", localOnly: "本机保存 · 不上传你的提醒内容", writeOne: "写下一件事", reload: "重新读取", noActiveReminders: "还没有正在提醒的事", noReminderHint: "写下一个即将发生的动作，或者先用符号把它留在锁屏上。", createReminder: "+ 新建",
    occurDate: "发生日期", occurTime: "发生时刻", formatDate: "格式：MMDD", formatTime: "格式：hhmm", dateTimeHint: "只有日期或只有时刻时，不会形成完整的定时提醒；留空表示不设时间。", daily: "每日重复", markImportant: "标记重要", markedImportant: "已标重要", markUrgent: "标记紧急", markedUrgent: "已标紧急", symbolLabel: "代表符号", listening: "正在听，请说出日期、时刻和事项…", speechHint: "日期和时刻会按编辑区最新文字智能识别并自动填入", saveReminder: "保存这件事", deleteThisReminder: "删除这件事", closeEditor: "关闭编辑", selectSymbol: "选择{hint}符号", badgePlaceholder: "输入 1–2 个汉字作为徽标", badgeRule: "自定义徽标请输入 1–2 个汉字；Emoji 请从上方代表符号分类选择", saveCheck: "请检查文字、日期、时刻和每日开关",
    notificationGuideTitle: "Android 锁屏通知设置", notificationGuideSubtitle: "由你选择哪些 App 出现在锁屏，不自动修改其他 App", specificAppTitle: "如果要关闭指定 App 的锁屏通知", allLockScreenTitle: "如果要隐藏全部的锁屏通知", moreItems: "还有 {count} 件，点击查看全部", stepOpenSettings: "打开系统设置。", stepNotifications: "进入“通知”。", stepAppNotifications: "打开“应用通知”。", stepChooseApp: "选择要调整的 App。", stepDisableApp: "关闭“不希望出现在锁屏的 App 通知”。", stepLockScreen: "打开“锁屏界面上的通知”。", stepDisableLockScreen: "关闭“在锁屏界面上显示通知”。", openAppNotifications: "一键进入：应用通知", openLockScreenNotifications: "一键进入：锁屏界面上的通知", appNotificationFallback: "应用通知入口无法直接打开，请按引导进入 设置 → 通知 → 应用通知。", lockScreenNotificationFallback: "锁屏界面通知入口无法直接打开，请按引导进入 设置 → 通知 → 锁屏界面上的通知。", voiceStart: "开始语音输入", voiceStop: "停止语音输入", permissionPhoto: "没有照片权限，仍可以继续使用内置背景", customBackgroundSaved: "自定义背景已保存；预览中的上下安全区会尽量避开重要内容", imageUnavailable: "图片暂时无法使用，请换一张图片再试", customBackgroundRemoved: "已移除自定义背景，回到内置背景", syncedLockScreen: "已同步到锁屏，点击关闭", unsyncedLockScreen: "未同步到锁屏，点击开启", notificationPermissionDenied: "提醒已保存，但系统通知权限未开启；请在系统设置中允许通知。", notificationScheduleFailed: "提醒已保存，但本机通知暂时无法排程；可以稍后重试。", wallpaperRefreshFailed: "提醒已保存，但后台锁屏颜色自动刷新暂时不可用；打开 App 或手动发布仍会更新。", localDataUnavailable: "本机提醒数据暂时无法读取", speechNoMatch: "没有听清内容，可以再试一次或直接手动输入", speechPermissionDenied: "麦克风或语音识别权限未开启，请在系统设置中允许后重试", speechNetworkError: "在线语音识别需要网络连接，请检查网络后重试", speechUnavailable: "语音识别暂时不可用，可以直接手动输入", speechPermissionNeeded: "需要麦克风和语音识别权限，暂时可以直接手动输入", reminderSaved: "已加入提醒", reminderUpdated: "提醒已更新", saveReminderFirst: "先写下这一件事，再保存", savedWithDateTime: "已识别日期和时刻并保存", loading: "正在打开你的提醒",
  },
  "zh-TW": {
    brand: "KEEP IN VIEW", countTitle: "眼前{count}件事", emptyTitle: "留在眼前的事", backgroundImages: "背景圖片", backgroundCount: "{count}張背景圖片", notificationSettings: "鎖定畫面通知設定", editReminder: "編輯提醒", newReminder: "留下一件要記得的事", adjustReminder: "調整這件事", publish: "發佈到桌布", publishing: "發佈中…", published: "已發佈到桌布", publishFailed: "發佈失敗", ok: "知道了", cancel: "取消", confirmDelete: "確認刪除", deleteReminder: "刪除這條提醒？", deleteReminderBody: "刪除後不會再出現在目前鎖定畫面預覽，也不會觸發後續提醒。", lockScreenPreview: "鎖定畫面預覽", allSyncedItems: "全部 {count} 件同步事項",
    lockScreenPosition: "鎖定畫面內容位置", lockScreenPositionHint: "避開時鐘、天氣和底部指紋區", lockScreenMode: "鎖定畫面顯示方式", lockScreenModeHint: "時間始終顯示，內容由你決定", top: "上方", center: "中間", bottom: "下方", all: "全顯", text: "文字", symbol: "符號", backgroundHint: "淡一點，讓提醒更清楚", sortHint: "鎖定畫面提醒按發生時間排序，臨近事項優先，到點事項置底", myImage: "我的圖片", operationHint: "操作提示", chooseImage: "從本機選擇圖片", processingImage: "正在處理圖片…", imageCropHint: "保持圖片比例鋪滿螢幕，邊緣可能會裁切", removeCustomImage: "移除自訂圖片",
    localNotifications: "本機提醒通知", localNotificationsHint: "只在事項有完整日期和時間時排程，不上傳提醒內容。", sound: "聲音", vibration: "震動", systemNotificationHint: "自行選擇需要關閉鎖定畫面通知的 App，為提醒預留清晰位置", openNotificationGuide: "開啟通知設定指引", quickPlaceholder: "寫下現在不能忘的事…", localOnly: "本機保存 · 不上傳你的提醒內容", writeOne: "寫下一件事", reload: "重新讀取", noActiveReminders: "還沒有正在提醒的事", noReminderHint: "寫下一個即將發生的動作，或者先用符號把它留在鎖定畫面上。", createReminder: "+ 新建",
    occurDate: "發生日期", occurTime: "發生時間", formatDate: "格式：MMDD", formatTime: "格式：hhmm", dateTimeHint: "只有日期或只有時間時，不會形成完整的定時提醒；留空表示不設時間。", daily: "每日重複", markImportant: "標記重要", markedImportant: "已標重要", markUrgent: "標記緊急", markedUrgent: "已標緊急", symbolLabel: "代表符號", listening: "正在聆聽，請說出日期、時間和事項…", speechHint: "日期和時間會按編輯區最新文字智能識別並自動填入", saveReminder: "保存這件事", deleteThisReminder: "刪除這件事", closeEditor: "關閉編輯", selectSymbol: "選擇{hint}符號", badgePlaceholder: "輸入 1–2 個漢字作為徽標", badgeRule: "自訂徽標請輸入 1–2 個漢字；Emoji 請從上方代表符號分類選擇", saveCheck: "請檢查文字、日期、時間和每日開關",
    notificationGuideTitle: "Android 鎖定畫面通知設定", notificationGuideSubtitle: "由你選擇哪些 App 出現在鎖定畫面，不自動修改其他 App", specificAppTitle: "如果要關閉指定 App 的鎖定畫面通知", allLockScreenTitle: "如果要隱藏全部的鎖定畫面通知", moreItems: "還有 {count} 件，點擊查看全部", stepOpenSettings: "開啟系統設定。", stepNotifications: "進入「通知」。", stepAppNotifications: "開啟「應用程式通知」。", stepChooseApp: "選擇要調整的 App。", stepDisableApp: "關閉「不希望出現在鎖定畫面的 App 通知」。", stepLockScreen: "開啟「鎖定畫面上的通知」。", stepDisableLockScreen: "關閉「在鎖定畫面上顯示通知」。", openAppNotifications: "一鍵進入：應用程式通知", openLockScreenNotifications: "一鍵進入：鎖定畫面上的通知", appNotificationFallback: "應用程式通知入口無法直接開啟，請按指引進入 設定 → 通知 → 應用程式通知。", lockScreenNotificationFallback: "鎖定畫面通知入口無法直接開啟，請按指引進入 設定 → 通知 → 鎖定畫面上的通知。", voiceStart: "開始語音輸入", voiceStop: "停止語音輸入", permissionPhoto: "沒有相片權限，仍可以繼續使用內建背景", customBackgroundSaved: "自訂背景已保存；預覽中的上下安全區會盡量避開重要內容", imageUnavailable: "圖片暫時無法使用，請換一張圖片再試", customBackgroundRemoved: "已移除自訂背景，回到內建背景", syncedLockScreen: "已同步到鎖定畫面，點擊關閉", unsyncedLockScreen: "未同步到鎖定畫面，點擊開啟", notificationPermissionDenied: "提醒已保存，但系統通知權限未開啟；請在系統設定中允許通知。", notificationScheduleFailed: "提醒已保存，但本機通知暫時無法排程；可以稍後重試。", wallpaperRefreshFailed: "提醒已保存，但背景鎖定畫面顏色自動更新暫時不可用；開啟 App 或手動發佈仍會更新。", localDataUnavailable: "本機提醒資料暫時無法讀取", speechNoMatch: "沒有聽清內容，可以再試一次或直接手動輸入", speechPermissionDenied: "麥克風或語音識別權限未開啟，請在系統設定中允許後重試", speechNetworkError: "線上語音識別需要網絡連線，請檢查網絡後重試", speechUnavailable: "語音識別暫時不可用，可以直接手動輸入", speechPermissionNeeded: "需要麥克風和語音識別權限，暫時可以直接手動輸入", reminderSaved: "已加入提醒", reminderUpdated: "提醒已更新", saveReminderFirst: "先寫下這件事，再保存", savedWithDateTime: "已識別日期和時間並保存", loading: "正在開啟你的提醒",
  },
  en: {
    brand: "KEEP IN VIEW", countTitle: "{count} things in view", emptyTitle: "Things to keep in view", backgroundImages: "Background images", backgroundCount: "{count} background images", notificationSettings: "Lock-screen notification settings", editReminder: "Edit reminders", newReminder: "A thing to remember", adjustReminder: "Adjust this reminder", publish: "Publish to wallpaper", publishing: "Publishing…", published: "Published to wallpaper", publishFailed: "Publish failed", ok: "Got it", cancel: "Cancel", confirmDelete: "Delete", deleteReminder: "Delete this reminder?", deleteReminderBody: "It will be removed from the current lock-screen preview and future reminders.", lockScreenPreview: "Lock-screen preview", allSyncedItems: "All {count} synced reminders",
    lockScreenPosition: "Lock-screen content position", lockScreenPositionHint: "Avoid the clock, weather and fingerprint area", lockScreenMode: "Lock-screen display", lockScreenModeHint: "Time is always shown; you choose the content", top: "Top", center: "Center", bottom: "Bottom", all: "All", text: "Text", symbol: "Symbol", backgroundHint: "Keep it light so reminders stay clear", sortHint: "Lock-screen reminders are sorted by time; upcoming items come first and due items go last", myImage: "My image", operationHint: "Notice", chooseImage: "Choose an image", processingImage: "Processing image…", imageCropHint: "The image fills the screen; edges may be cropped", removeCustomImage: "Remove custom image",
    localNotifications: "Device reminders", localNotificationsHint: "Schedules only when an item has a complete date and time; reminder content stays on device.", sound: "Sound", vibration: "Vibration", systemNotificationHint: "Choose which apps to hide from the lock screen and leave space for reminders", openNotificationGuide: "Open notification guide", quickPlaceholder: "Write something you cannot forget…", localOnly: "Saved on this device · Reminder content is not uploaded", writeOne: "Write one", reload: "Reload", noActiveReminders: "No active reminders", noReminderHint: "Write an upcoming action, or leave it on the lock screen with a symbol.", createReminder: "+ New",
    occurDate: "Date", occurTime: "Time", formatDate: "Format: MMDD", formatTime: "Format: hhmm", dateTimeHint: "A date or time alone does not create a complete scheduled reminder; leave blank for no time.", daily: "Repeat daily", markImportant: "Mark important", markedImportant: "Marked important", markUrgent: "Mark urgent", markedUrgent: "Marked urgent", symbolLabel: "Reminder symbol", listening: "Listening. Say the date, time and reminder…", speechHint: "Date and time are detected from the latest text in the editor", saveReminder: "Save reminder", deleteThisReminder: "Delete reminder", closeEditor: "Close editor", selectSymbol: "Select {hint} symbol", badgePlaceholder: "Enter 1–2 Chinese characters as a badge", badgeRule: "Use 1–2 Chinese characters for a custom badge; choose an Emoji from the categories above", saveCheck: "Check the text, date, time and daily setting",
    notificationGuideTitle: "Android lock-screen notifications", notificationGuideSubtitle: "Choose which apps appear on the lock screen; other apps are not changed automatically", specificAppTitle: "To hide notifications for specific apps", allLockScreenTitle: "To hide all lock-screen notifications", moreItems: "{count} more; tap to view all", stepOpenSettings: "Open system Settings.", stepNotifications: "Open Notifications.", stepAppNotifications: "Open App notifications.", stepChooseApp: "Choose an app to adjust.", stepDisableApp: "Turn off notifications you do not want on the lock screen.", stepLockScreen: "Open Lock-screen notifications.", stepDisableLockScreen: "Turn off Show notifications on the lock screen.", openAppNotifications: "Open: App notifications", openLockScreenNotifications: "Open: Lock-screen notifications", appNotificationFallback: "App notifications could not open directly. Follow Settings → Notifications → App notifications.", lockScreenNotificationFallback: "Lock-screen notifications could not open directly. Follow Settings → Notifications → Lock-screen notifications.", voiceStart: "Start voice input", voiceStop: "Stop voice input", permissionPhoto: "Photo permission is unavailable; built-in backgrounds are still available", customBackgroundSaved: "Custom background saved; the preview will avoid important safe areas where possible", imageUnavailable: "This image cannot be used. Try another image.", customBackgroundRemoved: "Custom background removed; returned to a built-in background", syncedLockScreen: "Synced to lock screen; tap to turn off", unsyncedLockScreen: "Not synced to lock screen; tap to turn on", notificationPermissionDenied: "Reminder saved, but notification permission is off. Allow notifications in system Settings.", notificationScheduleFailed: "Reminder saved, but device scheduling is temporarily unavailable. Try again later.", wallpaperRefreshFailed: "Reminder saved, but automatic lock-screen color refresh is unavailable. Open the app or publish manually to update.", localDataUnavailable: "Device reminders could not be loaded", speechNoMatch: "I could not hear that clearly. Try again or type it manually.", speechPermissionDenied: "Microphone or speech permission is off. Allow it in system Settings and try again.", speechNetworkError: "Online speech recognition needs a network connection. Check your connection and try again.", speechUnavailable: "Speech recognition is temporarily unavailable. You can type manually.", speechPermissionNeeded: "Microphone and speech permissions are required; you can type manually for now.", reminderSaved: "Reminder added", reminderUpdated: "Reminder updated", saveReminderFirst: "Write this reminder before saving", savedWithDateTime: "Date and time detected and saved", loading: "Opening your reminders",
  },
};

function systemLanguage(): Language {
  const locale = String(
    (
      NativeModules.I18nManager?.localeIdentifier ||
      NativeModules.LocalizationManager?.localeIdentifier ||
      NativeModules.SettingsManager?.settings?.AppleLocale ||
      Intl.DateTimeFormat().resolvedOptions().locale ||
      "en"
    ).replace("_", "-"),
  ).toLowerCase();
  if (locale.startsWith("zh-tw") || locale.startsWith("zh-hk") || locale.startsWith("zh-mo")) return "zh-TW";
  if (locale.startsWith("zh")) return "zh-CN";
  return locale.startsWith("en") ? "en" : "en";
}

export function getLanguage(): Language {
  return systemLanguage();
}

export function translate(key: MessageKey, params: Record<string, string | number> = {}, language = systemLanguage()): string {
  let value = messages[language][key];
  for (const [name, replacement] of Object.entries(params)) value = value.replaceAll(`{${name}}`, String(replacement));
  return value;
}

export function localizeKnownText(value: string): string {
  const map: Record<string, MessageKey> = {
    "已识别日期，请补充具体时刻后才会触发定时提醒": "dateTimeHint",
    "已识别时刻，请补充发生日期后才会形成完整的定时提醒": "dateTimeHint",
    "没有识别到日期或时刻，可以继续手动填写": "dateTimeHint",
  };
  const key = map[value];
  return key ? translate(key) : value;
}

export function useI18n() {
  const [language, setLanguage] = useState<Language>(() => getLanguage());

  useEffect(() => {
    const refresh = () => setLanguage(getLanguage());
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, []);

  return useMemo(() => ({ language, t: (key: MessageKey, params?: Record<string, string | number>) => translate(key, params, language) }), [language]);
}

export type { Language, MessageKey };
