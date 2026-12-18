import { useCallback, useEffect, useRef, useState } from 'react';

export type TtsLanguage = 'gu-IN' | 'en-IN' | 'en-US';

interface QueuedSentence {
  text: string;
  language: TtsLanguage;
  voice?: string;
  gujaratiVoice?: string;
  englishVoice?: string;
  playbackRate?: number;
  messageId?: string;
  turnStartMs?: number;
  micStopAtMs?: number;
}

function pickBestBrowserVoice(language: TtsLanguage): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (language === 'gu-IN') {
    return (
      voices.find((v) => /gu[-_]in/i.test(v.lang) && /dhwani|natural|google/i.test(v.name)) ||
      voices.find((v) => /gu[-_]in/i.test(v.lang)) ||
      voices.find((v) => /hi[-_]in|en[-_]in/i.test(v.lang))
    );
  }
  return (
    voices.find((v) => /en[-_]in/i.test(v.lang) && /neerja|heera|ravi|natural|google/i.test(v.name)) ||
    voices.find((v) => /en[-_]in/i.test(v.lang)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en') && /natural|google/i.test(v.name)) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'))
  );
}

export function useTTS(apiKeyHeader?: string) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [firstAudioMs, setFirstAudioMs] = useState<number | null>(null);
  const [micToAudioMs, setMicToAudioMs] = useState<number | null>(null);

  const queueRef = useRef<Array<{ item: QueuedSentence; audioPromise: Promise<Blob> }>>([]);
  const processingRef = useRef(false);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeUrlRef = useRef<string | null>(null);
  const abortPlaybackResolverRef = useRef<(() => void) | null>(null);
  const controllersRef = useRef<Set<AbortController>>(new Set());
  const playbackGenRef = useRef(0);

  const stop = useCallback(() => {
    // Increment generation token first so any in-flight async loop exits immediately
    playbackGenRef.current += 1;

    controllersRef.current.forEach((c) => c.abort());
    controllersRef.current.clear();
    queueRef.current = [];
    processingRef.current = false;

    abortPlaybackResolverRef.current?.();
    abortPlaybackResolverRef.current = null;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.onended = null;
      activeAudioRef.current.onerror = null;
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (activeUrlRef.current) {
      URL.revokeObjectURL(activeUrlRef.current);
      activeUrlRef.current = null;
    }
    setIsSpeaking(false);
    setSpeakingMessageId(null);
  }, []);

  const recordLatencyMarks = useCallback((item: QueuedSentence) => {
    const now = performance.now();
    if (item.turnStartMs) {
      setFirstAudioMs((prev) => prev ?? Math.round(now - item.turnStartMs!));
    }
    if (item.micStopAtMs) {
      setMicToAudioMs((prev) => prev ?? Math.round(now - item.micStopAtMs!));
    }
  }, []);

  const fetchServerTtsBlob = useCallback(
    async (item: QueuedSentence): Promise<Blob> => {
      const controller = new AbortController();
      controllersRef.current.add(controller);
      const timeoutId = window.setTimeout(() => controller.abort(), 12000);
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

        const res = await fetch('/api/tts', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            text: item.text,
            voice: item.voice,
            gujaratiVoice: item.gujaratiVoice || 'gu-IN-DhwaniNeural',
            englishVoice: item.englishVoice || 'en-IN-NeerjaExpressiveNeural',
            language: item.language,
          }),
        });
        if (!res.ok) {
          throw new Error(`TTS HTTP ${res.status}`);
        }
        return await res.blob();
      } finally {
        window.clearTimeout(timeoutId);
        controllersRef.current.delete(controller);
      }
    },
    [apiKeyHeader],
  );

  const playBrowserFallback = useCallback((item: QueuedSentence, genId: number): Promise<void> => {
    return new Promise((resolve) => {
      if (
        genId !== playbackGenRef.current ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        resolve();
        return;
      }

      const finish = () => {
        if (abortPlaybackResolverRef.current === finish) {
          abortPlaybackResolverRef.current = null;
        }
        resolve();
      };
      abortPlaybackResolverRef.current = finish;

      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = item.language;
      utter.rate = item.playbackRate || 1;
      const best = pickBestBrowserVoice(item.language);
      if (best) utter.voice = best;
      utter.onend = finish;
      utter.onerror = finish;
      window.speechSynthesis.speak(utter);
    });
  }, []);

  const drainQueue = useCallback(
    async (genId: number) => {
      if (processingRef.current || genId !== playbackGenRef.current) return;
      processingRef.current = true;
      setIsSpeaking(true);

      try {
        while (queueRef.current.length > 0 && genId === playbackGenRef.current) {
          const next = queueRef.current.shift()!;
          const { item, audioPromise } = next;
          if (item.messageId) setSpeakingMessageId(item.messageId);

          try {
            const blob = await audioPromise;
            if (genId !== playbackGenRef.current) return;

            recordLatencyMarks(item);

            await new Promise<void>((resolve) => {
              if (genId !== playbackGenRef.current) {
                resolve();
                return;
              }
              const url = URL.createObjectURL(blob);
              activeUrlRef.current = url;
              const audio = new Audio(url);
              audio.playbackRate = item.playbackRate || 1;
              activeAudioRef.current = audio;

              const cleanup = () => {
                if (abortPlaybackResolverRef.current === cleanup) {
                  abortPlaybackResolverRef.current = null;
                }
                if (activeUrlRef.current === url) {
                  URL.revokeObjectURL(url);
                  activeUrlRef.current = null;
                }
                if (activeAudioRef.current === audio) {
                  audio.onended = null;
                  audio.onerror = null;
                  audio.pause();
                  activeAudioRef.current = null;
                }
                resolve();
              };

              abortPlaybackResolverRef.current = cleanup;
              audio.onended = cleanup;
              audio.onerror = cleanup;
              audio.play().catch(cleanup);
            });
          } catch {
            if (genId !== playbackGenRef.current) return;

            recordLatencyMarks(item);
            await playBrowserFallback(item, genId);
          }
        }
      } finally {
        if (genId === playbackGenRef.current) {
          processingRef.current = false;
          setIsSpeaking(false);
          setSpeakingMessageId(null);
        }
      }
    },
    [playBrowserFallback, recordLatencyMarks],
  );

  const enqueueSentence = useCallback(
    (item: QueuedSentence) => {
      const cleaned = item.text.trim();
      if (!cleaned) return;
      const genId = playbackGenRef.current;
      const audioPromise = fetchServerTtsBlob({ ...item, text: cleaned });
      queueRef.current.push({ item: { ...item, text: cleaned }, audioPromise });
      void drainQueue(genId);
    },
    [drainQueue, fetchServerTtsBlob],
  );

  const speakNow = useCallback(
    (item: QueuedSentence) => {
      stop();
      enqueueSentence(item);
    },
    [enqueueSentence, stop],
  );

  const resetLatency = useCallback(() => {
    setFirstAudioMs(null);
    setMicToAudioMs(null);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    isSpeaking,
    speakingMessageId,
    firstAudioMs,
    micToAudioMs,
    resetLatency,
    enqueueSentence,
    speakNow,
    stop,
  };
}
