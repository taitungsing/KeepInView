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

  it("defaults time-only input to today or tomorrow", () => {
    expect(parseSpeechTranscript("9点 买票", now)).toMatchObject({
      parsedDate: "2026-11-21",
      parsedTime: "09:00",
      parsedText: "买票",
    });
    expect(parseSpeechTranscript("18点 参加会议", now)).toMatchObject({
      parsedDate: "2026-11-20",
      parsedTime: "18:00",
      parsedText: "参加会议",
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
