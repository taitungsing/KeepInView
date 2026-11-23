import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useCallback, useRef, useState } from "react";
import { translate } from "@/lib/i18n";

function mergeTranscript(base: string, next: string): string {
  const left = base.trim();
  const right = next.trim();
  if (!left) return right;
  if (!right) return left;
  if (right.startsWith(left)) return right;
  if (left.endsWith(right)) return left;
  const maxOverlap = Math.min(left.length, right.length);
  for (let size = maxOverlap; size > 0; size -= 1) {
    if (left.slice(-size) === right.slice(0, size)) return `${left}${right.slice(size)}`;
  }
  return `${left} ${right}`.replace(/\s+/g, " ").trim();
}

export function useSpeechRecognition(onTranscript?: (transcript: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const committedTranscript = useRef("");
  const interimTranscript = useRef("");

  useSpeechRecognitionEvent("start", () => {
    setIsListening(true);
    setError(null);
  });

  useSpeechRecognitionEvent("end", () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent("result", (event) => {
    const nextTranscript = event.results[0]?.transcript?.trim() ?? "";
    if (nextTranscript) {
      if (event.isFinal) {
        committedTranscript.current = mergeTranscript(committedTranscript.current, nextTranscript);
        interimTranscript.current = "";
      } else {
        interimTranscript.current = nextTranscript;
      }
      const accumulated = mergeTranscript(committedTranscript.current, interimTranscript.current);
      setTranscript(accumulated);
      // Android 可能每次只返回当前语音片段；向编辑区回传累计全文，避免停顿后前文消失。
      onTranscript?.(accumulated);
    }
    if (event.isFinal) setIsListening(false);
  });

  useSpeechRecognitionEvent("nomatch", () => {
    setIsListening(false);
    setError(translate("speechNoMatch"));
  });

  useSpeechRecognitionEvent("error", (event) => {
    setIsListening(false);
    if (event.error === "not-allowed") {
      setError(translate("speechPermissionDenied"));
      return;
    }
    if (event.error === "network") {
      setError(translate("speechNetworkError"));
      return;
    }
    setError(event.message || translate("speechUnavailable"));
  });

  const start = useCallback(async () => {
    setError(null);
    interimTranscript.current = "";
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError(translate("speechPermissionNeeded"));
        return false;
      }
      ExpoSpeechRecognitionModule.start({
        lang: "zh-CN",
        interimResults: true,
        // Android 13+ 上允许连续会话；额外的 endpointer 参数把短暂停顿放宽到约 2 秒。
        continuous: true,
        maxAlternatives: 1,
        addsPunctuation: true,
        androidIntentOptions: {
          EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2000,
          EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 2000,
          EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 300,
        },
        contextualStrings: [
          "月",
          "日",
          "点",
          "时",
          "分",
          "个字",
          "今天",
          "明天",
          "后天",
          "大后天",
          "本周",
          "下周",
          "会议",
          "约会",
          "考试",
          "买票",
          "关灯",
        ],
      });
      return true;
    } catch {
      setIsListening(false);
      setError(translate("speechUnavailable"));
      return false;
    }
  }, []);

  const stop = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      setIsListening(false);
    }
  }, []);

  const cancel = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.abort();
    } finally {
      setIsListening(false);
    }
  }, []);

  const resetTranscript = useCallback(() => {
    committedTranscript.current = "";
    interimTranscript.current = "";
    setTranscript("");
  }, []);

  return { isListening, transcript, error, start, stop, cancel, resetTranscript };
}
