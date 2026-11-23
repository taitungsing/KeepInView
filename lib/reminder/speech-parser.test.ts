import { describe, expect, it } from "vitest";
import { parseSpeechTranscript } from "./speech-parser";

const now = new Date(2026, 10, 20, 10, 30, 0);

describe("parseSpeechTranscript", () => {
  it("extracts month/day, time and keeps the matter text", () => {
    expect(parseSpeechTranscript("11月21日 下午2点30分 去银行", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "14:30",
      parsedText: "去银行",
      parseWarnings: [],
    });
  });

  it("supports relative dates and half-hour expressions", () => {
    expect(parseSpeechTranscript("明天上午8点半，东方荟湾上课", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "08:30",
      parsedText: "东方荟湾上课",
      parseWarnings: [],
    });
  });

  it("normalizes traditional Chinese date and time expressions", () => {
    expect(parseSpeechTranscript("下週三中午十二點半吃飯", now)).toMatchObject({
      parsedDate: "2026-11-25",
      parsedTime: "12:30",
      parsedText: "吃飯",
      parseWarnings: [],
    });
  });

  it("rolls tonight at twelve to the next day at midnight", () => {
    expect(parseSpeechTranscript("今天晚上12点睡觉", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "00:00",
      parsedText: "睡觉",
      parseWarnings: [],
    });
  });

  it("keeps noon at twelve on the same day", () => {
    expect(parseSpeechTranscript("今天中午12点吃饭", now)).toMatchObject({
      parsedDate: "2026-11-20",
      parsedTime: "12:00",
      parsedText: "吃饭",
      parseWarnings: [],
    });
  });

  it("rolls tonight at half past twelve while preserving minutes", () => {
    expect(parseSpeechTranscript("今晚12点半睡觉", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "00:30",
      parsedText: "睡觉",
      parseWarnings: [],
    });
  });

  it("treats tomorrow night midnight as the following day's midnight", () => {
    expect(parseSpeechTranscript("明晚12点睡觉", now)).toMatchObject({
      parsedDate: "2026-11-22",
      parsedTime: "00:00",
      parsedText: "睡觉",
      parseWarnings: [],
    });
  });

  it("rolls arbitrary parsed dates after night midnight", () => {
    expect(parseSpeechTranscript("后天晚上12点15分回家", now)).toMatchObject({
      parsedDate: "2026-11-23",
      parsedTime: "00:15",
      parsedText: "回家",
      parseWarnings: [],
    });
    expect(parseSpeechTranscript("下周一深夜0点半回家", now)).toMatchObject({
      parsedDate: "2026-11-24",
      parsedTime: "00:30",
      parsedText: "回家",
      parseWarnings: [],
    });
    expect(parseSpeechTranscript("3天后的晚上12点回家", now)).toMatchObject({
      parsedDate: "2026-11-24",
      parsedTime: "00:00",
      parsedText: "回家",
      parseWarnings: [],
    });
  });

  it("keeps midnight on the same date for dawn expressions", () => {
    expect(parseSpeechTranscript("明天凌晨0点半起床", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "00:30",
      parsedText: "起床",
      parseWarnings: [],
    });
    expect(parseSpeechTranscript("今天凌晨3点起床", now)).toMatchObject({
      parsedDate: "2026-11-20",
      parsedTime: "03:00",
      parsedText: "起床",
      parseWarnings: [],
    });
  });

  it("removes the spoken clock suffix without deleting the matter text", () => {
    expect(parseSpeechTranscript("明天早上7点钟起床", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "07:00",
      parsedText: "起床",
      parseWarnings: [],
    });
  });

  it("keeps a time-only input date empty so the user can choose it", () => {
    expect(parseSpeechTranscript("9点 买票", now)).toMatchObject({
      parsedDate: null,
      parsedTime: "09:00",
      parsedText: "买票",
      parseWarnings: ["已识别时刻，请补充发生日期后才会形成完整的定时提醒"],
    });
  });

  it("warns when only a date is present", () => {
    expect(parseSpeechTranscript("11月22日 理发", now)).toMatchObject({
      parsedDate: "2026-11-22",
      parsedTime: null,
      parsedText: "理发",
      parseWarnings: ["已识别日期，请补充具体时刻后才会触发定时提醒"],
    });
  });

  it("keeps text-only input editable", () => {
    expect(parseSpeechTranscript("提醒我关灯", now)).toMatchObject({
      parsedDate: null,
      parsedTime: null,
      parsedText: "关灯",
    });
  });
});
