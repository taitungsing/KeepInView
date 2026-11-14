import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useCallback, useState } from "react";

export function useSpeechRecognition(onTranscript?: (transcript: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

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
      setTranscript(nextTranscript);
      onTranscript?.(nextTranscript);
    }
    if (event.isFinal) setIsListening(false);
  });

  useSpeechRecognitionEvent("nomatch", () => {
    setIsListening(false);
    setError("没有听清内容，可以再试一次或直接手动输入");
  });

  useSpeechRecognitionEvent("error", (event) => {
    setIsListening(false);
    if (event.error === "not-allowed") {
      setError("麦克风或语音识别权限未开启，请在系统设置中允许后重试");
      return;
    }
    if (event.error === "network") {
      setError("在线语音识别需要网络连接，请检查网络后重试");
      return;
    }
    setError(event.message || "语音识别暂时不可用，可以直接手动输入");
  });

  const start = useCallback(async () => {
    setError(null);
    setTranscript("");
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setError("需要麦克风和语音识别权限，暂时可以直接手动输入");
        return false;
      }
      ExpoSpeechRecognitionModule.start({
        lang: "zh-CN",
        interimResults: true,
        continuous: false,
        maxAlternatives: 1,
        addsPunctuation: true,
        contextualStrings: ["月", "日", "点", "分", "会议", "约会", "考试", "买票", "关灯"],
      });
      return true;
    } catch {
      setIsListening(false);
      setError("语音识别服务暂时不可用，可以直接手动输入");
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

  return {
    isListening,
    transcript,
    error,
    start,
    stop,
    cancel,
  };
}
