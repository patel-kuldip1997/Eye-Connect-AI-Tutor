import { useCallback, useEffect, useRef, useState } from 'react';
import type { MotherTongue, ProficiencyLevel, TutorTurnResult } from '../types';
import type { LanguageMode } from './useSpeechRecognition';
import type { TtsLanguage } from './useTTS';

export interface ChatBubbleMessage {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  textNative?: string;
  followUpQuestion?: string;
  followUpQuestionNative?: string;
  replyLang?: TtsLanguage;
  streaming?: boolean;
  turnData?: TutorTurnResult;
}

const WELCOME_COPY: Record<
  MotherTongue,
  { text: string; textNative: string; q: string; qNative: string }
> = {
  gujarati: {
    text: "Hi! I'm Sophia, your English tutor. Tap the glowing orb and speak in Gujarati or English—I'll reply fast and fix any grammar mistakes.",
    textNative:
      'નમસ્તે! હું સોફિયા (Sophia) છું, તમારી ઇંગ્લિશ ટ્યુટર. ગોળ બટન દબાવીને ગુજરાતી કે અંગ્રેજીમાં બોલો—હું તરત જવાબ આપીશ અને વ્યાકરણ સુધારીશ.',
    q: 'What would you like to talk about today—your work, study, or daily routine?',
    qNative: 'આજે તમે શેના વિશે વાત કરવા માંગો છો—તમારું કામ, અભ્યાસ કે દિનચર્યા?',
  },
  hindi: {
    text: "Hi! I'm Sophia, your English tutor. Tap the glowing orb and speak naturally—I'll reply fast and help polish your English.",
    textNative:
      'नमस्ते! मैं सोफिया (Sophia) हूँ, आपकी इंग्लिश ट्यूटर। बोलना शुरू करें—मैं तुरंत जवाब दूँगा और व्याकरण सुधारूँगी।',
    q: 'What would you like to talk about today—your work, study, or daily routine?',
    qNative: 'आज आप किस बारे में बात करना चाहेंगे—काम, पढ़ाई या दिनचर्या?',
  },
  english: {
    text: "Hi! I'm Sophia, your English tutor. Tap the glowing orb and speak naturally—I'll reply quickly with gentle grammar coaching.",
    textNative: '',
    q: 'What would you like to talk about today—your work, study, or daily routine?',
    qNative: '',
  },
};

export function buildInitialMessage(
  motherTongue: MotherTongue,
  scenario?: { title: string; openingLine: string } | null,
): ChatBubbleMessage {
  if (scenario) {
    return {
      id: 'welcome',
      role: 'tutor',
      text: scenario.openingLine,
      replyLang: 'en-IN',
    };
  }
  const w = WELCOME_COPY[motherTongue];
  return {
    id: 'welcome',
    role: 'tutor',
    text: w.text,
    textNative: w.textNative,
    followUpQuestion: w.q,
    followUpQuestionNative: w.qNative,
    replyLang: 'en-IN',
  };
}

interface UseChatOptions {
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  languageMode: LanguageMode;
  apiKeyHeader?: string;
  voiceName: string;
  gujaratiVoice: string;
  englishVoice: string;
  playbackRate: number;
  autoSpeak: boolean;
  scenario?: {
    title: string;
    context: string;
    openingLine: string;
  } | null;
  onSentenceReady: (params: {
    text: string;
    language: TtsLanguage;
    voice: string;
    gujaratiVoice: string;
    englishVoice: string;
    playbackRate: number;
    messageId: string;
    turnStartMs: number;
    micStopAtMs?: number;
  }) => void;
  onStopTts: () => void;
  onScoreRecorded: (score: number, xp: number) => void;
}

export function useChat(options: UseChatOptions) {
  const {
    motherTongue,
    level,
    languageMode,
    apiKeyHeader,
    voiceName,
    gujaratiVoice,
    englishVoice,
    playbackRate,
    autoSpeak,
    scenario,
    onSentenceReady,
    onStopTts,
    onScoreRecorded,
  } = options;

  const [messages, setMessages] = useState<ChatBubbleMessage[]>(() => [
    buildInitialMessage(motherTongue, scenario),
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firstTokenMs, setFirstTokenMs] = useState<number | null>(null);
  const [totalMs, setTotalMs] = useState<number | null>(null);

  const interactionIdRef = useRef<string | undefined>(undefined);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!scenario && messages.length === 1 && messages[0].id === 'welcome') {
      setMessages([buildInitialMessage(motherTongue)]);
    }
  }, [motherTongue, scenario, messages.length]);

  useEffect(() => {
    if (scenario) {
      interactionIdRef.current = undefined;
      setMessages([buildInitialMessage(motherTongue, scenario)]);
    }
  }, [scenario, motherTongue]);

  const cancelTurn = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsThinking(false);
  }, []);

  const resetChat = useCallback(() => {
    cancelTurn();
    onStopTts();
    interactionIdRef.current = undefined;
    setError(null);
    setFirstTokenMs(null);
    setTotalMs(null);
    setMessages([buildInitialMessage(motherTongue, scenario)]);
  }, [cancelTurn, motherTongue, onStopTts, scenario]);

  const sendMessage = useCallback(
    async (payload: {
      message?: string;
      audioBase64?: string;
      audioMimeType?: string;
      micStopAtMs?: number;
    }) => {
      cancelTurn();
      onStopTts();
      setError(null);
      setFirstTokenMs(null);
      setTotalMs(null);

      const turnStartMs = performance.now();
      const controller = new AbortController();
      abortRef.current = controller;

      const optimisticUserId = `u-${Date.now()}`;
      const streamingTutorId = `t-${Date.now() + 1}`;
      let firstTokenRecorded = false;
      let spokenReplyLen = 0;
      let firstSentenceQueued = false;
      let tailQueued = false;

      setMessages((prev) => [
        ...prev,
        {
          id: optimisticUserId,
          role: 'user',
          text: payload.message || 'Processing voice...',
        },
        {
          id: streamingTutorId,
          role: 'tutor',
          text: '',
          streaming: true,
        },
      ]);
      setIsThinking(true);

      const enqueueAudioSegment = (text: string, fallbackLang: TtsLanguage) => {
        if (!autoSpeak || controller.signal.aborted) return;
        const cleaned = text.trim();
        if (!cleaned) return;
        const resolvedLang: TtsLanguage = /[\u0A80-\u0AFF]/.test(cleaned) ? 'gu-IN' : fallbackLang;
        onSentenceReady({
          text: cleaned,
          language: resolvedLang,
          voice: voiceName,
          gujaratiVoice,
          englishVoice,
          playbackRate,
          messageId: streamingTutorId,
          turnStartMs,
          micStopAtMs: payload.micStopAtMs,
        });
      };

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

        const res = await fetch('/api/tutor/turn-stream', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            message: payload.message,
            audioBase64: payload.audioBase64,
            audioMimeType: payload.audioMimeType,
            motherTongue,
            level,
            languageMode,
            mode: scenario ? 'roleplay' : 'tutor',
            scenarioContext: scenario?.context,
            previousInteractionId: interactionIdRef.current,
          }),
        });

        if (!res.ok || !res.body) {
          const errData = await res.json().catch(() => ({ error: 'Request failed' }));
          throw new Error(errData.error || 'Request failed');
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let sseBuffer = '';
        let finalResult: (TutorTurnResult & { replyLang?: TtsLanguage }) | null = null;

        const processSseBlock = (block: string) => {
          const lines = block.split('\n');
          let eventType = 'message';
          let dataLine = '';
          for (const line of lines) {
            if (line.startsWith('event:')) eventType = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLine += line.slice(5).trim();
          }
          if (!dataLine) return;
          const parsed = JSON.parse(dataLine);

          if (eventType === 'partial') {
            if (!firstTokenRecorded) {
              firstTokenRecorded = true;
              setFirstTokenMs(Math.round(performance.now() - turnStartMs));
            }
            const replyLang: TtsLanguage = parsed.replyLang === 'gu-IN' ? 'gu-IN' : 'en-IN';
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamingTutorId
                  ? {
                      ...m,
                      text: parsed.reply || m.text,
                      textNative: parsed.replyNative ?? m.textNative,
                      followUpQuestion: parsed.followUpQuestion ?? m.followUpQuestion,
                      followUpQuestionNative:
                        parsed.followUpQuestionNative ?? m.followUpQuestionNative,
                      replyLang,
                    }
                  : m,
              ),
            );
            // Start TTS immediately as soon as the very first sentence of `reply` finishes
            if (autoSpeak && !firstSentenceQueued && parsed.reply) {
              const replyText = String(parsed.reply);
              const firstSentenceMatch = replyText.match(/^([\s\S]*?[.!?।])(?=\s|$)/);
              if (firstSentenceMatch && firstSentenceMatch[1].trim().length > 3) {
                firstSentenceQueued = true;
                spokenReplyLen = firstSentenceMatch[0].length;
                enqueueAudioSegment(firstSentenceMatch[1], replyLang);
              }
            }
          } else if (eventType === 'done') {
            finalResult = parsed as TutorTurnResult & { replyLang?: TtsLanguage };
          } else if (eventType === 'error') {
            throw new Error(parsed.error || 'Streaming failed');
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          sseBuffer += decoder.decode(value, { stream: true });

          const blocks = sseBuffer.split('\n\n');
          sseBuffer = blocks.pop() || '';
          for (const block of blocks) {
            processSseBlock(block);
          }
        }
        if (sseBuffer.trim()) {
          processSseBlock(sseBuffer);
        }

        const resolvedFinal = finalResult as (TutorTurnResult & { replyLang?: TtsLanguage }) | null;
        if (!resolvedFinal) {
          throw new Error('No reply received from tutor server. Please check API key and try again.');
        }

        interactionIdRef.current = resolvedFinal.interactionId;
        setTotalMs(Math.round(performance.now() - turnStartMs));
        onScoreRecorded(resolvedFinal.fluencyScore, 15);
        const replyLang: TtsLanguage = resolvedFinal.replyLang === 'gu-IN' ? 'gu-IN' : 'en-IN';

        setMessages((prev) =>
          prev.map((m) => {
            if (m.id === optimisticUserId) {
              return { ...m, text: resolvedFinal.userTranscript || payload.message || m.text };
            }
            if (m.id === streamingTutorId) {
              return {
                ...m,
                text: resolvedFinal.reply,
                textNative: resolvedFinal.replyNative,
                followUpQuestion: resolvedFinal.followUpQuestion,
                followUpQuestionNative: resolvedFinal.followUpQuestionNative,
                replyLang,
                streaming: false,
                turnData: resolvedFinal,
              };
            }
            return m;
          }),
        );

        if (!tailQueued) {
          tailQueued = true;
          const remainingReply = resolvedFinal.reply.slice(spokenReplyLen).trim();
          const remainingAll = `${remainingReply} ${resolvedFinal.followUpQuestion || ''}`.trim();
          enqueueAudioSegment(remainingAll, replyLang);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setMessages((prev) =>
            prev.filter((m) => m.id !== optimisticUserId && m.id !== streamingTutorId),
          );
          return;
        }
        setMessages((prev) =>
          prev.filter((m) => m.id !== optimisticUserId && m.id !== streamingTutorId),
        );
        setError(err instanceof Error ? err.message : 'Something went wrong');
      } finally {
        setIsThinking(false);
        abortRef.current = null;
      }
    },
    [
      apiKeyHeader,
      autoSpeak,
      cancelTurn,
      englishVoice,
      gujaratiVoice,
      languageMode,
      level,
      motherTongue,
      onScoreRecorded,
      onSentenceReady,
      onStopTts,
      playbackRate,
      scenario,
      voiceName,
    ],
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return {
    messages,
    isThinking,
    error,
    setError,
    firstTokenMs,
    totalMs,
    sendMessage,
    cancelTurn,
    resetChat,
  };
}
