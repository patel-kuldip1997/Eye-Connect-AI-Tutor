import { useCallback, useEffect, useRef, useState } from 'react';

export type LanguageMode = 'auto' | 'gu-IN' | 'en-IN';
export type SttLanguage = 'gu-IN' | 'en-IN';

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as Record<string, unknown>;
  return (win.SpeechRecognition || win.webkitSpeechRecognition || null) as
    | (new () => BrowserSpeechRecognition)
    | null;
}

/** Detects Gujarati Unicode range (\u0A80-\u0AFF), defaulting otherwise to en-IN. */
export function detectLanguageFromText(text: string): SttLanguage {
  return /[\u0A80-\u0AFF]/.test(text) ? 'gu-IN' : 'en-IN';
}

const DISALLOWED_SCRIPT_REGEX = /[\u0400-\u08FF\u0B00-\u1FFF\u2C00-\uD7FF\uF900-\uFAFF]/g;

function keepAllowedScripts(text: string): string {
  return text.replace(DISALLOWED_SCRIPT_REGEX, '').replace(/\s{2,}/g, ' ').trim();
}

export function useSpeechRecognition(apiKeyHeader?: string) {
  const [liveTranscript, setLiveTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<SttLanguage>('en-IN');
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const finalTextRef = useRef('');
  const sttAbortRef = useRef<AbortController | null>(null);

  const isBrowserSttSupported = Boolean(getSpeechRecognitionCtor());

  const startLiveStt = useCallback((mode: LanguageMode) => {
    const Ctor = getSpeechRecognitionCtor();
    finalTextRef.current = '';
    setLiveTranscript('');
    setDetectedLanguage(mode === 'gu-IN' ? 'gu-IN' : 'en-IN');
    if (!Ctor) return false;

    try {
      recognitionRef.current?.abort();
      const rec = new Ctor();
      // In auto mode start with en-IN; transcript Unicode check upgrades to gu-IN if Gujarati appears
      rec.lang = mode === 'gu-IN' ? 'gu-IN' : 'en-IN';
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        let interim = '';
        let finalSeg = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalSeg += `${piece} `;
          } else {
            interim += piece;
          }
        }
        if (finalSeg) {
          finalTextRef.current = `${finalTextRef.current} ${finalSeg}`.trim();
        }
        const combined = keepAllowedScripts(`${finalTextRef.current} ${interim}`);
        setLiveTranscript(combined);
        if (mode === 'auto' && combined) {
          setDetectedLanguage(detectLanguageFromText(combined));
        }
      };

      rec.onerror = () => {
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      rec.start();
      recognitionRef.current = rec;
      setListening(true);
      return true;
    } catch {
      return false;
    }
  }, []);

  const stopLiveStt = useCallback((): { transcript: string; detectedLanguage: SttLanguage } => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setListening(false);
    const text = keepAllowedScripts(finalTextRef.current || liveTranscript);
    const lang = text ? detectLanguageFromText(text) : detectedLanguage;
    return { transcript: text, detectedLanguage: lang };
  }, [detectedLanguage, liveTranscript]);

  const transcribeServerAudio = useCallback(
    async (params: {
      audioBase64: string;
      audioMimeType: string;
      languageHint: LanguageMode;
    }): Promise<{ transcript: string; detectedLanguage: SttLanguage }> => {
      sttAbortRef.current?.abort();
      const controller = new AbortController();
      sttAbortRef.current = controller;
      setTranscribing(true);

      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

        const res = await fetch('/api/stt', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify(params),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Speech-to-text failed');
        const transcript = String(data.transcript || '');
        const resolvedLang: SttLanguage =
          params.languageHint === 'gu-IN'
            ? 'gu-IN'
            : params.languageHint === 'en-IN'
              ? 'en-IN'
              : detectLanguageFromText(transcript);
        setDetectedLanguage(resolvedLang);
        return {
          transcript,
          detectedLanguage: resolvedLang,
        };
      } finally {
        setTranscribing(false);
      }
    },
    [apiKeyHeader],
  );

  const cancelStt = useCallback(() => {
    sttAbortRef.current?.abort();
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    setTranscribing(false);
  }, []);

  useEffect(() => {
    return () => {
      cancelStt();
    };
  }, [cancelStt]);

  return {
    isBrowserSttSupported,
    liveTranscript,
    detectedLanguage,
    listening,
    transcribing,
    startLiveStt,
    stopLiveStt,
    transcribeServerAudio,
    cancelStt,
  };
}
