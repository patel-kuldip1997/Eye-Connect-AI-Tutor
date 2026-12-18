import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Send,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel, SavedMistake, TutorTurnResult } from '../types';
import { LiveVoiceClient } from '../lib/audio';
import { useRecorder, type RecordedAudio } from '../hooks/useRecorder';
import {
  detectLanguageFromText,
  useSpeechRecognition,
  type LanguageMode,
} from '../hooks/useSpeechRecognition';
import { useTTS, type TtsLanguage } from '../hooks/useTTS';
import { useChat, type ChatBubbleMessage } from '../hooks/useChat';
import { Header } from './Header';
import { ChatList } from './ChatList';
import { Waveform, type VoiceState } from './Waveform';
import { VoiceOrb } from './VoiceOrb';
import { StatusText } from './StatusText';

interface Props {
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  voiceName: string;
  onVoiceChange: (voice: string) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  initialScenario?: {
    title: string;
    context: string;
    openingLine: string;
    keyPhrases?: string[];
    goal?: string;
  } | null;
  onScoreRecorded: (score: number, xpEarned: number) => void;
  onSaveMistake: (mistake: Omit<SavedMistake, 'id' | 'savedAt'>) => void;
}

interface LiveCorrectionItem {
  id: string;
  hasError: boolean;
  original: string;
  corrected: string;
  explanation: string;
  ruleTag: string;
  betterPhrases: string[];
  saved?: boolean;
}

const STARTER_TOPICS = [
  'Ask me 3 interview questions and fix my mistakes.',
  'Let us talk about my daily routine.',
  'Check my English grammar with a short chat.',
];

const QUICK_REPLIES = [
  'Yes, I agree with that.',
  'Can you explain in Gujarati?',
  'Ask me the next question!',
];

const STORAGE_KEY_GU_VOICE = 'sophia_gujarati_voice';
const STORAGE_KEY_EN_VOICE = 'sophia_english_voice';

function isMaleVoice(voiceId: string): boolean {
  return /Niranjan|Prabhat|Puck/i.test(voiceId);
}

export function EyeConnectTutor({
  motherTongue,
  level,
  apiKeyHeader,
  voiceName,
  onVoiceChange,
  theme,
  onToggleTheme,
  initialScenario,
  onScoreRecorded,
  onSaveMistake,
}: Props) {
  const [subMode, setSubMode] = useState<'coach' | 'live'>('coach');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('auto');
  const [gujaratiVoice, setGujaratiVoice] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY_GU_VOICE) || 'gu-IN-DhwaniNeural',
  );
  const [englishVoice, setEnglishVoice] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY_EN_VOICE) || 'en-IN-NeerjaExpressiveNeural',
  );
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [autoListen, setAutoListen] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [inputText, setInputText] = useState('');
  const [replyHints, setReplyHints] = useState<Array<{ english: string; nativeMeaning: string }>>(
    [],
  );
  const [loadingHints, setLoadingHints] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [localError, setLocalError] = useState<string | null>(null);

  // Bidirectional live call state
  const [liveStatus, setLiveStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'closed' | 'error'
  >('idle');
  const [liveMuted, setLiveMuted] = useState(false);
  const [tutorSpeaking, setTutorSpeaking] = useState(false);
  const [liveQuickText, setLiveQuickText] = useState('');
  const [liveFeed, setLiveFeed] = useState<
    Array<{ id: string; speaker: 'You' | 'Sophia'; text: string }>
  >([]);
  const [liveCorrections, setLiveCorrections] = useState<LiveCorrectionItem[]>([]);

  const liveScrollRef = useRef<HTMLDivElement>(null);
  const liveClientRef = useRef<LiveVoiceClient | null>(null);
  const liveFeedRef = useRef(liveFeed);
  liveFeedRef.current = liveFeed;
  const lastCheckedUtteranceRef = useRef('');
  const submittingVoiceRef = useRef(false);
  const startingMicRef = useRef(false);
  const wasSpeakingRef = useRef(false);

  const tts = useTTS(apiKeyHeader);
  const speech = useSpeechRecognition(apiKeyHeader);

  const chat = useChat({
    motherTongue,
    level,
    languageMode,
    apiKeyHeader,
    voiceName,
    gujaratiVoice,
    englishVoice,
    playbackRate,
    autoSpeak,
    scenario: initialScenario,
    onSentenceReady: tts.enqueueSentence,
    onStopTts: tts.stop,
    onScoreRecorded,
  });

  const handleCapturedVoice = useCallback(
    async (audio: RecordedAudio) => {
      if (submittingVoiceRef.current) return;
      submittingVoiceRef.current = true;
      try {
        const sttLive = speech.stopLiveStt();
        setReplyHints([]);
        tts.resetLatency();

        if (sttLive.transcript) {
          await chat.sendMessage({
            message: sttLive.transcript,
            micStopAtMs: audio.stoppedAtMs,
          });
          return;
        }

        if (!audio.hasSpeech) {
          setLocalError("Didn't catch your voice — tap the orb and speak clearly near the mic.");
          return;
        }

        // Send recorded audio straight to streaming tutor (avoids extra /api/stt round-trip)
        if (audio.base64) {
          await chat.sendMessage({
            audioBase64: audio.base64,
            audioMimeType: audio.mimeType,
            micStopAtMs: audio.stoppedAtMs,
          });
        }
      } finally {
        submittingVoiceRef.current = false;
      }
    },
    [chat, speech, tts],
  );

  const recorder = useRecorder({
    silenceDurationMs: 750,
    silenceThreshold: 0.025,
    timesliceMs: 150,
    onAutoStop: (audio) => {
      void handleCapturedVoice(audio);
    },
  });

  // Pre-warm mic on mount if permission is already granted so first tap has zero startup delay
  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((status) => {
        if (status.state === 'granted' && subMode === 'coach') {
          void recorder.ensureWarmMic().catch(() => {});
        }
      })
      .catch(() => {});
  }, [recorder.ensureWarmMic, subMode]);

  useEffect(() => {
    liveScrollRef.current?.scrollTo({
      top: liveScrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [liveFeed]);

  useEffect(() => {
    return () => {
      liveClientRef.current?.disconnect();
      tts.stop();
      chat.cancelTurn();
      speech.cancelStt();
      recorder.releaseMic();
    };
  }, [chat.cancelTurn, recorder.releaseMic, speech.cancelStt, tts.stop]);

  const startMicTurn = useCallback(async () => {
    if (startingMicRef.current || recorder.isRecording) return;
    startingMicRef.current = true;
    setLocalError(null);
    chat.setError(null);
    tts.stop();
    chat.cancelTurn();
    try {
      await recorder.startRecording(true);
      speech.startLiveStt(languageMode);
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Microphone permission is required. Please allow mic access in your browser.',
      );
    } finally {
      startingMicRef.current = false;
    }
  }, [chat, languageMode, recorder, speech, tts]);

  const stopMicTurn = useCallback(async () => {
    const audio = await recorder.stopRecording();
    if (audio) {
      await handleCapturedVoice(audio);
    } else {
      speech.stopLiveStt();
    }
  }, [handleCapturedVoice, recorder, speech]);

  // Hands-free Auto-Listen after AI finishes speaking
  useEffect(() => {
    if (wasSpeakingRef.current && !tts.isSpeaking) {
      if (autoListen && subMode === 'coach' && !chat.isThinking && !recorder.isRecording) {
        void startMicTurn();
      }
    }
    wasSpeakingRef.current = tts.isSpeaking;
  }, [autoListen, chat.isThinking, recorder.isRecording, startMicTurn, subMode, tts.isSpeaking]);

  const voiceState: VoiceState = recorder.isRecording
    ? 'listening'
    : chat.isThinking || speech.transcribing
      ? 'thinking'
      : tts.isSpeaking
        ? 'speaking'
        : 'idle';

  const handleOrbClick = () => {
    if (voiceState === 'listening') {
      void stopMicTurn();
      return;
    }
    // Barge-in when speaking/thinking, or normal start when idle
    void startMicTurn();
  };

  const handleSendText = async (textToSend?: string) => {
    const trimmed = (textToSend ?? inputText).trim();
    if (!trimmed) return;
    if (!textToSend) setInputText('');
    setReplyHints([]);
    setLocalError(null);
    tts.resetLatency();
    await chat.sendMessage({ message: trimmed });
  };

  const sessionStats = useMemo(() => {
    const scored = chat.messages.filter((m) => m.turnData?.fluencyScore);
    if (scored.length === 0) return { turns: 0, avg: 0 };
    const avg = Math.round(
      scored.reduce((acc, m) => acc + (m.turnData?.fluencyScore ?? 0), 0) / scored.length,
    );
    return { turns: scored.length, avg };
  }, [chat.messages]);

  async function fetchReplyHints() {
    const latestTutor = [...chat.messages].reverse().find((m) => m.role === 'tutor');
    const question =
      latestTutor?.followUpQuestion || latestTutor?.text || 'Tell me about your day.';
    setLoadingHints(true);
    setLocalError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;
      const res = await fetch('/api/tutor/hint', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question, motherTongue, level }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load hints');
      setReplyHints(data.hints || []);
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : 'Unable to fetch reply suggestions');
    } finally {
      setLoadingHints(false);
    }
  }

  function handleSaveToVault(msgId: string, data: TutorTurnResult) {
    onSaveMistake({
      original: data.correction.wrong || data.correction.original,
      corrected: data.correction.right || data.correction.corrected,
      explanation: data.correction.explanation_gu || data.correction.explanation,
      ruleTag: data.correction.ruleTag,
      betterPhrases: data.betterPhrases,
    });
    setSavedIds((prev) => ({ ...prev, [msgId]: true }));
  }

  function replayTutorMessage(msg: ChatBubbleMessage) {
    const fullText = `${msg.text} ${msg.followUpQuestion || ''}`.trim();
    const language: TtsLanguage = msg.replyLang || detectLanguageFromText(fullText);
    tts.speakNow({
      text: fullText,
      language,
      voice: voiceName,
      gujaratiVoice,
      englishVoice,
      playbackRate,
      messageId: msg.id,
    });
  }

  function playPhraseAudio(phrase: string) {
    tts.speakNow({
      text: phrase,
      language: detectLanguageFromText(phrase),
      voice: voiceName,
      gujaratiVoice,
      englishVoice,
      playbackRate,
    });
  }

  async function runLiveQuickCheck(utterance: string) {
    if (!utterance || utterance.length < 6 || utterance === lastCheckedUtteranceRef.current) {
      return;
    }
    lastCheckedUtteranceRef.current = utterance;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;
      const res = await fetch('/api/tutor/quick-check', {
        method: 'POST',
        headers,
        body: JSON.stringify({ utterance, motherTongue, level }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setLiveCorrections((prev) => [
        {
          id: `lc-${Date.now()}`,
          hasError: Boolean(data.hasError),
          original: data.original || utterance,
          corrected: data.corrected || utterance,
          explanation: data.explanation || '',
          ruleTag: data.ruleTag || 'Fluency',
          betterPhrases: data.betterPhrases || [],
        },
        ...prev.slice(0, 9),
      ]);
    } catch {
      // ignore transient quick-check error
    }
  }

  async function startLiveCall() {
    setLocalError(null);
    tts.stop();
    chat.cancelTurn();
    recorder.releaseMic();
    setLiveStatus('connecting');
    setLiveFeed([]);
    setLiveCorrections([]);
    lastCheckedUtteranceRef.current = '';
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

      const tokenRes = await fetch('/api/live/token', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          motherTongue,
          level,
          mode: initialScenario ? 'roleplay' : 'tutor',
          scenarioContext: initialScenario?.context,
          voiceName,
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok) throw new Error(tokenData.error || 'Could not start live session');

      const client = new LiveVoiceClient();
      liveClientRef.current = client;

      await client.connect({
        token: tokenData.token,
        model: tokenData.model,
        initialPrompt: initialScenario
          ? `Start the roleplay immediately with your opening line: "${initialScenario.openingLine}"`
          : 'Greet the learner warmly as Sophia, their Eye Connect spoken English tutor, and ask one easy opening question in English so they can answer you right away.',
        callbacks: {
          onStatus: (status, detail) => {
            setLiveStatus(status);
            if (status === 'error' && detail) setLocalError(detail);
          },
          onUserTranscript: (text) => {
            setLiveFeed((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'You') {
                return [...prev.slice(0, -1), { ...last, text: `${last.text} ${text}`.trim() }];
              }
              return [...prev, { id: `lu-${Date.now()}`, speaker: 'You', text }];
            });
          },
          onTutorTranscript: (text) => {
            setLiveFeed((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'Sophia') {
                return [...prev.slice(0, -1), { ...last, text: `${last.text}${text}` }];
              }
              return [...prev, { id: `lt-${Date.now()}`, speaker: 'Sophia', text }];
            });
          },
          onTutorSpeakingChange: (speaking) => setTutorSpeaking(speaking),
          onTurnComplete: () => {
            onScoreRecorded(88, 10);
            const latestUser = [...liveFeedRef.current]
              .reverse()
              .find((item) => item.speaker === 'You');
            if (latestUser?.text) {
              void runLiveQuickCheck(latestUser.text);
            }
          },
        },
      });
    } catch (e) {
      setLiveStatus('error');
      setLocalError(e instanceof Error ? e.message : 'Failed to connect live voice call');
    }
  }

  function endLiveCall() {
    liveClientRef.current?.disconnect();
    liveClientRef.current = null;
    setLiveStatus('idle');
    setTutorSpeaking(false);
    setLiveMuted(false);
  }

  function toggleMute() {
    const next = !liveMuted;
    setLiveMuted(next);
    liveClientRef.current?.setMuted(next);
  }

  const activeError = localError || chat.error;
  const isInsecureOrigin = typeof window !== 'undefined' && !window.isSecureContext;
  const secureLanUrl =
    typeof window !== 'undefined'
      ? `https://${window.location.hostname}:3443`
      : '';

  return (
    <div className="flex flex-col gap-3.5 safe-area-pb">
      {isInsecureOrigin && (
        <div
          role="status"
          className="glass-panel rounded-2xl border px-4 py-3 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--explain-border)', background: 'var(--explain-bg)' }}
        >
          <div className="text-[var(--text-primary)]">
            <span className="font-bold">Mic blocked on insecure HTTP URL:</span> To allow microphone
            access on this device, open the secure HTTPS link.
          </div>
          <a
            href={secureLanUrl}
            className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
          >
            Open {secureLanUrl}
          </a>
        </div>
      )}
      <Header
        title={initialScenario ? initialScenario.title : 'Sophia — English Tutor'}
        micWarm={recorder.micWarm}
        languageMode={languageMode}
        onLanguageModeChange={setLanguageMode}
        autoSpeak={autoSpeak}
        onToggleAutoSpeak={() => {
          const next = !autoSpeak;
          setAutoSpeak(next);
          if (!next) tts.stop();
        }}
        gujaratiVoice={gujaratiVoice}
        voiceGender={isMaleVoice(englishVoice) || isMaleVoice(gujaratiVoice) ? 'male' : 'female'}
        onVoiceGenderChange={(gender) => {
          const nextGu = gender === 'male' ? 'gu-IN-NiranjanNeural' : 'gu-IN-DhwaniNeural';
          const nextEn = gender === 'male' ? 'en-IN-PrabhatNeural' : 'en-IN-NeerjaExpressiveNeural';
          setGujaratiVoice(nextGu);
          setEnglishVoice(nextEn);
          localStorage.setItem(STORAGE_KEY_GU_VOICE, nextGu);
          localStorage.setItem(STORAGE_KEY_EN_VOICE, nextEn);
          onVoiceChange(nextEn);
          tts.speakNow({
            text:
              gender === 'male'
                ? "Hi! I'm Sophia, your English tutor in male voice."
                : "Hi! I'm Sophia, your English tutor in female voice.",
            language: 'en-IN',
            gujaratiVoice: nextGu,
            englishVoice: nextEn,
            playbackRate,
          });
        }}
        onGujaratiVoiceChange={(v) => {
          setGujaratiVoice(v);
          localStorage.setItem(STORAGE_KEY_GU_VOICE, v);
          tts.speakNow({
            text: 'નમસ્તે! હું સોફિયા છું, અમદાવાદથી તમારી ટ્યુટર.',
            language: 'gu-IN',
            gujaratiVoice: v,
            englishVoice,
            playbackRate,
          });
        }}
        englishVoice={englishVoice}
        onEnglishVoiceChange={(v) => {
          setEnglishVoice(v);
          localStorage.setItem(STORAGE_KEY_EN_VOICE, v);
          onVoiceChange(v);
          tts.speakNow({
            text: "Hi! I'm Sophia, ready to practice spoken English with you.",
            language: 'en-IN',
            gujaratiVoice,
            englishVoice: v,
            playbackRate,
          });
        }}
        playbackRate={playbackRate}
        onPlaybackRateChange={setPlaybackRate}
        subMode={subMode}
        onSubModeChange={(mode) => {
          if (mode === 'coach') {
            endLiveCall();
          } else {
            tts.stop();
            chat.cancelTurn();
            recorder.releaseMic();
          }
          setSubMode(mode);
        }}
        onResetChat={() => {
          setReplyHints([]);
          chat.resetChat();
        }}
        theme={theme}
        onToggleTheme={onToggleTheme}
        turnsCount={sessionStats.turns}
        avgScore={sessionStats.avg}
      />

      {initialScenario && (
        <div className="glass-panel rounded-2xl p-3.5 space-y-2 text-xs">
          {initialScenario.goal && (
            <div className="text-[var(--text-primary)]">
              <span className="font-bold text-indigo-600 dark:text-indigo-300">Goal: </span>
              {initialScenario.goal}
            </div>
          )}
          {initialScenario.keyPhrases && initialScenario.keyPhrases.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">Starters:</span>
              {initialScenario.keyPhrases.map((phrase, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInputText(phrase)}
                  className="rounded-lg border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2.5 py-1 text-[var(--text-primary)] hover:border-indigo-400/50"
                >
                  {phrase}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeError && (
        <div
          role="alert"
          className="glass-panel rounded-2xl border px-4 py-3 text-sm flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--err-border)', background: 'var(--err-bg)' }}
        >
          <div className="flex items-center gap-2 text-[var(--err-text)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{activeError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              chat.setError(null);
            }}
            className="text-xs font-semibold underline text-[var(--err-text)]"
          >
            Dismiss
          </button>
        </div>
      )}

      {subMode === 'live' ? (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 glass-panel rounded-2xl flex flex-col items-center justify-between p-6 text-center">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Real-Time Voice Call
            </div>

            <div className="my-8 flex flex-col items-center gap-4">
              <div
                className={`flex h-28 w-28 items-center justify-center rounded-full border-2 transition ${
                  liveStatus === 'connected'
                    ? tutorSpeaking
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                      : 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                    : 'border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--text-muted)]'
                }`}
              >
                {tutorSpeaking ? (
                  <div className="flex items-center gap-1.5 h-8">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className="voice-bar w-1.5 h-7 rounded-full bg-emerald-500"
                        style={{ animationDelay: `${i * 0.12}s` }}
                      />
                    ))}
                  </div>
                ) : (
                  <Mic className="h-8 w-8" />
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {liveStatus === 'idle' && 'Ready to start voice call'}
                  {liveStatus === 'connecting' && 'Connecting call...'}
                  {liveStatus === 'connected' &&
                    (tutorSpeaking ? 'Tutor is speaking...' : 'Listening — your turn to speak')}
                  {liveStatus === 'closed' && 'Call ended'}
                  {liveStatus === 'error' && 'Connection failed'}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Headphones recommended to prevent speaker echo.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5">
              {liveStatus !== 'connected' ? (
                <button
                  type="button"
                  onClick={startLiveCall}
                  disabled={liveStatus === 'connecting'}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {liveStatus === 'connecting' ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <PhoneCall className="h-4 w-4" />
                  )}
                  Start Call
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="flex items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    {liveMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {liveMuted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={endLiveCall}
                    className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    <PhoneOff className="h-4 w-4" />
                    End Call
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 glass-panel rounded-2xl flex flex-col p-4 h-[320px] lg:h-[460px]">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border-glass)] pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Live Transcript
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">Two-way voice</span>
            </div>

            <div ref={liveScrollRef} className="flex-1 space-y-3 overflow-y-auto pr-1">
              {liveFeed.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-xs text-[var(--text-muted)] px-4">
                  Click Start Call. Your tutor will greet you and ask the first question.
                </div>
              ) : (
                liveFeed.map((item) => (
                  <div
                    key={item.id}
                    className={`flex flex-col ${item.speaker === 'You' ? 'items-end' : 'items-start'}`}
                  >
                    <span className="mb-1 text-[10px] font-semibold text-[var(--text-muted)]">
                      {item.speaker}
                    </span>
                    <div
                      className={`max-w-[90%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                        item.speaker === 'You'
                          ? 'text-white'
                          : 'glass-panel-strong text-[var(--text-primary)]'
                      }`}
                      style={
                        item.speaker === 'You'
                          ? { background: 'var(--surface-user-bubble)' }
                          : undefined
                      }
                    >
                      {item.text}
                    </div>
                  </div>
                ))
              )}
            </div>

            {liveStatus === 'connected' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!liveQuickText.trim()) return;
                  const txt = liveQuickText.trim();
                  liveClientRef.current?.sendText(txt);
                  setLiveFeed((prev) => [
                    ...prev,
                    { id: `ltx-${Date.now()}`, speaker: 'You', text: txt },
                  ]);
                  void runLiveQuickCheck(txt);
                  setLiveQuickText('');
                }}
                className="mt-3 flex gap-2 border-t border-[var(--border-glass)] pt-3"
              >
                <input
                  value={liveQuickText}
                  onChange={(e) => setLiveQuickText(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Send
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-4 glass-panel rounded-2xl flex flex-col p-4 h-[320px] lg:h-[460px]">
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border-glass)] pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--ok-text)]">
                Live Grammar Notes
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">Auto-checked</span>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {liveCorrections.length === 0 ? (
                <div className="flex h-full items-center justify-center text-center text-xs text-[var(--text-muted)] px-4">
                  As you speak in the call, sentence corrections appear here.
                </div>
              ) : (
                liveCorrections.map((item) => (
                  <div
                    key={item.id}
                    className="glass-panel-strong rounded-xl p-3 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-full bg-[var(--surface-glass)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                        {item.ruleTag}
                      </span>
                      {item.hasError && (
                        <button
                          type="button"
                          disabled={item.saved}
                          onClick={() => {
                            onSaveMistake({
                              original: item.original,
                              corrected: item.corrected,
                              explanation: item.explanation,
                              ruleTag: item.ruleTag,
                              betterPhrases: item.betterPhrases,
                            });
                            setLiveCorrections((prev) =>
                              prev.map((c) => (c.id === item.id ? { ...c, saved: true } : c)),
                            );
                          }}
                          className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:underline disabled:opacity-50"
                        >
                          <BookmarkPlus className="h-3 w-3" />
                          {item.saved ? 'Saved' : 'Save'}
                        </button>
                      )}
                    </div>

                    {item.hasError ? (
                      <>
                        <div className="line-through text-[var(--err-text)]">{item.original}</div>
                        <div className="text-[var(--ok-text)] font-semibold">{item.corrected}</div>
                        <p className="text-[var(--text-secondary)]">{item.explanation}</p>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 text-[var(--ok-text)] font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Clean: "{item.original}"
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl flex flex-col overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-glass)] px-4 py-2.5 bg-[var(--surface-glass-strong)]">
            <button
              type="button"
              onClick={fetchReplyHints}
              disabled={loadingHints}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:opacity-90"
            >
              {loadingHints ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Lightbulb className="h-3.5 w-3.5" />
              )}
              Suggest Reply
            </button>

            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={autoListen}
                onChange={(e) => setAutoListen(e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              Hands-Free Auto-Listen
            </label>
          </div>

          <ChatList
            messages={chat.messages}
            motherTongue={motherTongue}
            speakingMessageId={tts.speakingMessageId}
            savedIds={savedIds}
            isRecording={recorder.isRecording}
            liveTranscript={speech.liveTranscript}
            languageMode={languageMode}
            starterTopics={STARTER_TOPICS}
            disabled={chat.isThinking}
            onSelectStarter={(topic) => void handleSendText(topic)}
            onReplay={replayTutorMessage}
            onStopReplay={tts.stop}
            onSaveMistake={handleSaveToVault}
            onPlayPhrase={playPhraseAudio}
          />

          {replyHints.length > 0 && (
            <div className="border-t border-[var(--border-glass)] bg-amber-500/10 px-4 py-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <span>Tap a sample reply</span>
                <button
                  type="button"
                  onClick={() => setReplyHints([])}
                  className="hover:underline"
                >
                  Hide
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {replyHints.map((h, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setInputText(h.english)}
                    className="glass-panel-strong rounded-xl p-2.5 text-left text-xs hover:border-indigo-400/50"
                  >
                    <div className="font-semibold text-[var(--text-primary)]">{h.english}</div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {h.nativeMeaning}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Central Glowing Voice Dock */}
          <div className="border-t border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-4 sm:px-5 space-y-3">
            <div className="flex flex-col items-center gap-3">
              <Waveform bars={recorder.bars} state={voiceState} />
              <VoiceOrb state={voiceState} audioLevel={recorder.audioLevel} onClick={handleOrbClick} />
              <StatusText
                state={voiceState}
                firstTokenMs={chat.firstTokenMs}
                micToAudioMs={tts.micToAudioMs}
                onStop={() => {
                  tts.stop();
                  chat.cancelTurn();
                }}
              />
            </div>

            {!chat.isThinking && (
              <div className="flex flex-wrap justify-center gap-1.5">
                {QUICK_REPLIES.map((qr, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void handleSendText(qr)}
                    className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendText();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type in English or ગુજરાતી..."
                aria-label="Message input"
                className="flex-1 min-w-0 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)]"
              />
              <button
                type="submit"
                disabled={chat.isThinking || !inputText.trim()}
                aria-label="Send message"
                className="genz-gradient-btn inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-semibold disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
