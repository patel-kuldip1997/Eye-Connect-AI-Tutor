import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Download,
  Gauge,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import type {
  MotherTongue,
  ProficiencyLevel,
  SavedMistake,
  StimulerAnalysisResult,
  StimulerPrompt,
} from '../types';
import { VoiceRecorder, playSpeechAudio } from '../lib/audio';

interface Props {
  prompts: StimulerPrompt[];
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  onScoreRecorded: (scorePercent: number, xpEarned: number) => void;
  onSaveMistake: (mistake: Omit<SavedMistake, 'id' | 'savedAt'>) => void;
}

export function StimulerSpeechLab({
  prompts,
  motherTongue,
  level,
  apiKeyHeader,
  onScoreRecorded,
  onSaveMistake,
}: Props) {
  const [labMode, setLabMode] = useState<'60s' | 'mock'>('60s');
  const [mockPart, setMockPart] = useState<1 | 2 | 3>(1);
  const [mockAnswers, setMockAnswers] = useState<
    Array<{ part: number; question: string; transcript: string }>
  >([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(prompts[0]?.id || '');
  const [customQuestion, setCustomQuestion] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [typedSpeech, setTypedSpeech] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<StimulerAnalysisResult | null>(null);
  const [savedFixes, setSavedFixes] = useState<Record<number, boolean>>({});

  const recorderRef = useRef<VoiceRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const categories = [
    'All',
    '60s Impromptu',
    'IELTS Part 1',
    'IELTS Part 2 Cue Card',
    'IELTS Part 3',
    'Career & Tech',
  ];

  const filteredPrompts = useMemo(() => {
    if (categoryFilter === 'All') return prompts;
    return prompts.filter((p) => p.category === categoryFilter);
  }, [prompts, categoryFilter]);

  const activePrompt = useMemo(
    () => prompts.find((p) => p.id === selectedPromptId) || filteredPrompts[0] || prompts[0],
    [prompts, filteredPrompts, selectedPromptId],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recorderRef.current?.cleanup();
    };
  }, []);

  async function speakText(text: string) {
    setError(null);
    try {
      await playSpeechAudio({
        text,
        apiKeyHeader,
        style: 'clear, articulate IELTS speaking examiner',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio playback failed');
    }
  }

  async function runAnalysis(payload: {
    transcriptText?: string;
    audioBase64?: string;
    audioMimeType?: string;
    durationSeconds: number;
  }) {
    setAnalyzing(true);
    setError(null);
    setSavedFixes({});
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

      const promptTitle = useCustom
        ? 'Custom Speaking Prompt'
        : activePrompt?.title || 'Impromptu Speech';
      const promptText = useCustom ? customQuestion.trim() : activePrompt?.prompt || '';

      const res = await fetch('/api/stimuler/analyze', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          promptTitle,
          promptText,
          durationSeconds: payload.durationSeconds,
          transcriptText: payload.transcriptText,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          motherTongue,
          level,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed');
      const result = data as StimulerAnalysisResult;
      setAnalysis(result);
      const normalized = Math.min(100, Math.round((result.estimatedIeltsBand / 9) * 100));
      onScoreRecorded(normalized, 25);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not analyze speech');
    } finally {
      setAnalyzing(false);
    }
  }

  async function toggleRecording() {
    setError(null);
    if (!recording) {
      if (useCustom && !customQuestion.trim()) {
        setError('Please enter your custom question first.');
        return;
      }
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        recorderRef.current = rec;
        setElapsedSec(0);
        setRecording(true);
        timerRef.current = window.setInterval(() => {
          setElapsedSec((s) => s + 1);
        }, 1000);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Microphone permission denied');
      }
    } else {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRecording(false);
      const audio = await recorderRef.current?.stop();
      if (audio) {
        await runAnalysis({
          audioBase64: audio.base64,
          audioMimeType: audio.mimeType,
          durationSeconds: Math.max(5, elapsedSec),
        });
      }
    }
  }

  async function handleTextAnalyze(e: React.FormEvent) {
    e.preventDefault();
    if (!typedSpeech.trim() || analyzing) return;
    if (useCustom && !customQuestion.trim()) {
      setError('Please enter your custom question first.');
      return;
    }
    const wordCount = typedSpeech.trim().split(/\s+/).length;
    await runAnalysis({
      transcriptText: typedSpeech.trim(),
      durationSeconds: Math.max(15, Math.round(wordCount / 2)),
    });
  }

  const targetSec = useCustom ? 60 : activePrompt?.targetSeconds || 60;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Gauge className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Speech Lab & IELTS Evaluation
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {labMode === '60s'
                ? '60-Second Speech Evaluation & Band Report'
                : '3-Part IELTS Speaking Mock Test'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {labMode === '60s'
                ? 'Measures fluency, pronunciation clarity, vocabulary range, grammar, speaking pace (WPM), and filler words.'
                : 'Examiner asks Part 1, Part 2 Cue Card, and Part 3 questions aloud and calculates your estimated band score.'}
            </p>
          </div>
          <div className="flex w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setLabMode('60s')}
              className={`flex-1 sm:flex-none rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                labMode === '60s'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              60s Speech Lab
            </button>
            <button
              onClick={() => {
                setLabMode('mock');
                setMockPart(1);
                setMockAnswers([]);
                setAnalysis(null);
                const p1 = prompts.find((p) => p.category === 'IELTS Part 1');
                if (p1) void speakText(`Part 1. ${p1.prompt}`);
              }}
              className={`flex-1 sm:flex-none rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                labMode === 'mock'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              IELTS 3-Part Mock
            </button>
          </div>
        </div>
      </div>

      {labMode === 'mock' && (() => {
        const mockPrompt =
          mockPart === 1
            ? prompts.find((p) => p.category === 'IELTS Part 1') || prompts[0]
            : mockPart === 2
              ? prompts.find((p) => p.category === 'IELTS Part 2 Cue Card') || prompts[1] || prompts[0]
              : prompts.find((p) => p.category === 'IELTS Part 3') || prompts[2] || prompts[0];

        async function handleMockSubmit(payload: {
          transcriptText?: string;
          audioBase64?: string;
          audioMimeType?: string;
          durationSeconds: number;
        }) {
          if (!mockPrompt) return;
          setAnalyzing(true);
          setError(null);
          try {
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

            if (mockPart < 3) {
              const res = await fetch('/api/tutor/turn', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  message: payload.transcriptText,
                  audioBase64: payload.audioBase64,
                  audioMimeType: payload.audioMimeType,
                  motherTongue,
                  level,
                  mode: 'lesson',
                  scenarioContext: `IELTS Speaking Part ${mockPart} Examiner Question: ${mockPrompt.prompt}`,
                }),
              });
              const turnData = await res.json();
              if (!res.ok) throw new Error(turnData.error || 'Mock turn failed');
              const updated = [
                ...mockAnswers,
                { part: mockPart, question: mockPrompt.prompt, transcript: turnData.userTranscript },
              ];
              setMockAnswers(updated);
              const nextPart = (mockPart + 1) as 2 | 3;
              setMockPart(nextPart);
              const nextPrompt =
                nextPart === 2
                  ? prompts.find((p) => p.category === 'IELTS Part 2 Cue Card') || prompts[0]
                  : prompts.find((p) => p.category === 'IELTS Part 3') || prompts[0];
              if (nextPrompt) {
                void speakText(`Thank you. Moving to Part ${nextPart}. ${nextPrompt.prompt}`);
              }
            } else {
              const res = await fetch('/api/stimuler/analyze', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  promptTitle: 'Full 3-Part IELTS Speaking Mock Test',
                  promptText: [
                    ...mockAnswers.map((a) => `Part ${a.part}: ${a.question}`),
                    `Part 3: ${mockPrompt.prompt}`,
                  ].join(' | '),
                  durationSeconds: payload.durationSeconds + 90,
                  transcriptText: [
                    ...mockAnswers.map((a) => `[Part ${a.part}] ${a.transcript}`),
                    payload.transcriptText ? `[Part 3] ${payload.transcriptText}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n'),
                  audioBase64: payload.audioBase64,
                  audioMimeType: payload.audioMimeType,
                  motherTongue,
                  level,
                }),
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || 'Final IELTS scoring failed');
              setAnalysis(data as StimulerAnalysisResult);
              const normalized = Math.min(100, Math.round((data.estimatedIeltsBand / 9) * 100));
              onScoreRecorded(normalized, 40);
            }
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Mock test error');
          } finally {
            setAnalyzing(false);
          }
        }

        return (
          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                {[1, 2, 3].map((p) => (
                  <span
                    key={p}
                    className={`rounded-md px-3 py-1 text-xs font-bold ${
                      mockPart === p
                        ? 'bg-indigo-700 text-white'
                        : mockPart > p
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    Part {p}
                  </span>
                ))}
              </div>
              {mockPrompt && (
                <button
                  onClick={() => speakText(`Part ${mockPart}. ${mockPrompt.prompt}`)}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                >
                  <Volume2 className="h-4 w-4" />
                  Repeat Question
                </button>
              )}
            </div>

            {mockPrompt && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  Examiner • Part {mockPart}
                </div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {mockPrompt.prompt}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={async () => {
                  if (!recording) {
                    try {
                      const rec = new VoiceRecorder();
                      await rec.start();
                      recorderRef.current = rec;
                      setElapsedSec(0);
                      setRecording(true);
                      timerRef.current = window.setInterval(
                        () => setElapsedSec((s) => s + 1),
                        1000,
                      );
                    } catch (e) {
                      setError(e instanceof Error ? e.message : 'Mic access denied');
                    }
                  } else {
                    if (timerRef.current) {
                      window.clearInterval(timerRef.current);
                      timerRef.current = null;
                    }
                    setRecording(false);
                    const audio = await recorderRef.current?.stop();
                    if (audio) {
                      await handleMockSubmit({
                        audioBase64: audio.base64,
                        audioMimeType: audio.mimeType,
                        durationSeconds: Math.max(10, elapsedSec),
                      });
                    }
                  }
                }}
                disabled={analyzing}
                className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold ${
                  recording
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recording ? 'Stop & Submit' : `Answer Part ${mockPart} by Voice`}
              </button>

              <input
                value={typedSpeech}
                onChange={(e) => setTypedSpeech(e.target.value)}
                placeholder={`Or type your Part ${mockPart} answer...`}
                className="w-full sm:w-auto sm:flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <button
                onClick={() => {
                  if (!typedSpeech.trim()) return;
                  const txt = typedSpeech.trim();
                  setTypedSpeech('');
                  void handleMockSubmit({ transcriptText: txt, durationSeconds: 35 });
                }}
                disabled={analyzing || !typedSpeech.trim()}
                className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-40"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : mockPart < 3 ? (
                  'Next Part'
                ) : (
                  'Finish & Score'
                )}
              </button>
            </div>
          </div>
        );
      })()}

      {/* Prompt Picker */}
      {labMode === '60s' && (
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    setCategoryFilter(cat);
                    setUseCustom(false);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    !useCustom && categoryFilter === cat
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              onClick={() => setUseCustom((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                useCustom
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {useCustom ? 'Using Custom Prompt' : '+ Custom Topic'}
            </button>
          </div>

          {!useCustom ? (
            <>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPrompts.map((p) => {
                  const selected = activePrompt?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPromptId(p.id);
                        setAnalysis(null);
                      }}
                      className={`rounded-lg border p-3.5 text-left transition ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50/70 text-slate-900 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-indigo-700 dark:text-indigo-300">{p.category}</span>
                        <span className="text-slate-500 dark:text-slate-400">{p.targetSeconds}s</span>
                      </div>
                      <div className="mt-1 text-sm font-bold">{p.title}</div>
                    </button>
                  );
                })}
              </div>

              {activePrompt && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 dark:border-indigo-500/30 dark:bg-indigo-500/10 p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200">
                        {activePrompt.category} • Target {activePrompt.targetSeconds}s
                      </span>
                      <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                        {activePrompt.prompt}
                      </p>
                    </div>
                    <button
                      onClick={() => speakText(activePrompt.prompt)}
                      className="shrink-0 flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                    >
                      <Volume2 className="h-4 w-4" />
                      Hear Prompt
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {activePrompt.cuePoints.map((pt, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        • {pt}
                      </span>
                    ))}
                  </div>

                  {motherTongue !== 'english' && (
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      {motherTongue === 'gujarati'
                        ? activePrompt.gujaratiHint
                        : activePrompt.hindiHint}
                    </p>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Enter your IELTS Cue Card or Speaking Question:
              </label>
              <input
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder="e.g., Describe an unforgettable journey you took recently..."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}

          {/* Recorder + Text Input */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-4">
            <button
              onClick={toggleRecording}
              disabled={analyzing}
              className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                recording
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {recording ? 'Stop & Analyze' : `Start ${targetSec}s Recording`}
            </button>

            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 px-3.5 py-2 text-sm font-mono tabular-nums">
              <Clock
                className={`h-4 w-4 ${
                  recording ? 'text-rose-600 animate-pulse' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              />
              <span className="text-slate-900 dark:text-white font-bold">
                00:{String(elapsedSec).padStart(2, '0')}
              </span>
              <span className="text-slate-400">/ 00:{String(targetSec).padStart(2, '0')}</span>
            </div>

            <form onSubmit={handleTextAnalyze} className="flex w-full sm:w-auto sm:flex-1 min-w-0 gap-2">
              <input
                value={typedSpeech}
                onChange={(e) => setTypedSpeech(e.target.value)}
                placeholder="Or type/paste your speech response..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={analyzing || !typedSpeech.trim()}
                className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-40"
              >
                {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Analyze'}
              </button>
            </form>
          </div>

          {analyzing && (
            <div className="flex items-center gap-2 text-sm text-indigo-700 dark:text-indigo-300">
              <Loader2 className="h-4 w-4 animate-spin" />
              Scoring IELTS Band, filler words, pronunciation, and vocabulary...
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}
        </div>
      )}

      {/* 360-Degree Speech Report */}
      {analysis && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Speech Evaluation Report
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const reportText = [
                    `Eye Connect — Speech Evaluation Report`,
                    `Estimated IELTS Band: ${analysis.estimatedIeltsBand.toFixed(1)} / 9.0 (CEFR ${analysis.cefrLevel})`,
                    `Fluency: ${analysis.subScores.fluency}/9 | Pronunciation: ${analysis.subScores.pronunciation}/9 | Vocabulary: ${analysis.subScores.vocabulary}/9 | Grammar: ${analysis.subScores.grammar}/9`,
                    `Pace: ${analysis.wordsPerMinute} WPM`,
                    ``,
                    `Transcript:`,
                    analysis.transcript,
                    ``,
                    `Band 8+ Model Answer:`,
                    analysis.modelAnswer,
                    ``,
                    `Next Steps:`,
                    ...analysis.actionableRoadmap.map((s, i) => `${i + 1}. ${s}`),
                  ].join('\n');
                  const blob = new Blob([reportText], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `eye-connect-speech-report.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Download Report
              </button>
              <button
                onClick={() => {
                  setAnalysis(null);
                  setTypedSpeech('');
                  setElapsedSec(0);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Attempt
              </button>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Estimated IELTS Band
                </span>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <span className="text-5xl font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                    {analysis.estimatedIeltsBand.toFixed(1)}
                  </span>
                  <span className="text-sm text-slate-400">/ 9.0</span>
                  <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                    CEFR {analysis.cefrLevel}
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
                <div className="flex items-center gap-1.5 rounded-md bg-slate-100 dark:bg-slate-800 px-3 py-1.5">
                  <Activity className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-slate-600 dark:text-slate-300">Pace:</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {analysis.wordsPerMinute} WPM
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-md bg-slate-100 dark:bg-slate-800 px-3 py-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  <span className="text-slate-600 dark:text-slate-300">Fillers:</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {analysis.fillerWords.reduce((s, f) => s + f.count, 0)}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 space-y-4">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                4-Pillar Speech Breakdown
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { label: 'Fluency & Coherence', val: analysis.subScores.fluency, color: 'bg-indigo-600' },
                  { label: 'Pronunciation & Clarity', val: analysis.subScores.pronunciation, color: 'bg-emerald-600' },
                  { label: 'Vocabulary (Lexical)', val: analysis.subScores.vocabulary, color: 'bg-sky-600' },
                  { label: 'Grammar Accuracy', val: analysis.subScores.grammar, color: 'bg-amber-500' },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-300">{metric.label}</span>
                      <span className="tabular-nums text-slate-900 dark:text-white">
                        {metric.val.toFixed(1)} / 9.0
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full ${metric.color}`}
                        style={{ width: `${Math.min(100, (metric.val / 9) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
                {analysis.nativeSummary}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Your Transcript & Filler Words
              </h3>
              <p className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {analysis.transcript}
              </p>
              <div className="flex flex-wrap gap-2">
                {analysis.fillerWords.length === 0 ? (
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" /> Zero filler words detected
                  </span>
                ) : (
                  analysis.fillerWords.map((fw, idx) => (
                    <span
                      key={idx}
                      className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                    >
                      "{fw.word}" × {fw.count}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Pronunciation & Clarity Tips
              </h3>
              {analysis.pronunciationTips.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Your pronunciation and clarity were strong throughout.
                </p>
              ) : (
                <div className="space-y-2">
                  {analysis.pronunciationTips.map((pt, i) => (
                    <div
                      key={i}
                      className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3 text-xs"
                    >
                      <div>
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">
                          {pt.word}
                        </span>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-400">{pt.tip}</p>
                      </div>
                      <button
                        onClick={() => speakText(pt.word)}
                        className="shrink-0 rounded-md border border-slate-200 bg-white p-1.5 text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Vocabulary Upgrades
              </div>
              {analysis.vocabularyUpgrades.map((v, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3.5 text-xs space-y-1.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-400 line-through">{v.basicWord}</span>
                    <span className="text-slate-400">→</span>
                    {v.betterAlternatives.map((alt, j) => (
                      <span
                        key={j}
                        className="rounded bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-semibold text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                      >
                        {alt}
                      </span>
                    ))}
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 italic">
                    "{v.exampleSentence}"
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Grammar Fixes</h3>
              {analysis.grammarFixes.length === 0 ? (
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  No major grammar errors found.
                </p>
              ) : (
                analysis.grammarFixes.map((fix, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {fix.ruleTag}
                      </span>
                      <button
                        disabled={savedFixes[i]}
                        onClick={() => {
                          onSaveMistake({
                            original: fix.original,
                            corrected: fix.corrected,
                            explanation: fix.explanation,
                            ruleTag: fix.ruleTag,
                            betterPhrases: [],
                          });
                          setSavedFixes((prev) => ({ ...prev, [i]: true }));
                        }}
                        className="flex items-center gap-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:underline disabled:opacity-50"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        {savedFixes[i] ? 'Saved' : 'Save Fix'}
                      </button>
                    </div>
                    <div className="text-rose-700 dark:text-rose-300">✗ {fix.original}</div>
                    <div className="text-emerald-700 dark:text-emerald-300 font-semibold">
                      ✓ {fix.corrected}
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{fix.explanation}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/10 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-base font-bold text-slate-900 dark:text-white">
                Band 8+ Model Rewrite (Using Your Ideas)
              </div>
              <button
                onClick={() => speakText(analysis.modelAnswer)}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Volume2 className="h-4 w-4" />
                Listen to Model Answer
              </button>
            </div>
            <p className="rounded-lg border border-emerald-200 bg-white dark:border-emerald-500/30 dark:bg-slate-950 p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {analysis.modelAnswer}
            </p>
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                Next Practice Roadmap
              </div>
              <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300">
                {analysis.actionableRoadmap.map((step, i) => (
                  <li key={i}>
                    {i + 1}. {step}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
