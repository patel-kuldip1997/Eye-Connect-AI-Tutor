import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import type { LessonData, MotherTongue, ProficiencyLevel, TutorTurnResult } from '../types';
import { VoiceRecorder, playSpeechAudio } from '../lib/audio';

interface Props {
  lessons: LessonData[];
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  completedIds: string[];
  onCompleteLesson: (lessonId: string, score: number) => void;
  onAddCustomLesson: (lesson: LessonData) => void;
}

interface TranslationEval {
  isCorrect: boolean;
  score: number;
  userTranscript: string;
  correctedSentence: string;
  feedback: string;
  nativeExplanation: string;
  naturalAlternative: string;
}

export function FluencyStudio({
  lessons,
  motherTongue,
  level,
  apiKeyHeader,
  completedIds,
  onCompleteLesson,
  onAddCustomLesson,
}: Props) {
  const [selectedLessonId, setSelectedLessonId] = useState<string>(lessons[0]?.id || '');
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [customTopic, setCustomTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [pickedIndices, setPickedIndices] = useState<number[]>([]);
  const [jumbleChecked, setJumbleChecked] = useState<boolean | null>(null);

  const [transIdx, setTransIdx] = useState(0);
  const [transAnswer, setTransAnswer] = useState('');
  const [transEval, setTransEval] = useState<TranslationEval | null>(null);
  const [evaluatingTrans, setEvaluatingTrans] = useState(false);
  const [recordingTrans, setRecordingTrans] = useState(false);

  const [freeText, setFreeText] = useState('');
  const [freeTurns, setFreeTurns] = useState<
    Array<{ userText: string; result: TutorTurnResult }>
  >([]);
  const [freeInteractionId, setFreeInteractionId] = useState<string | undefined>(undefined);
  const [evaluatingFree, setEvaluatingFree] = useState(false);
  const [recordingFree, setRecordingFree] = useState(false);

  const recorderRef = useRef<VoiceRecorder | null>(null);

  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || lessons[0],
    [lessons, selectedLessonId],
  );

  const shuffledWords = useMemo(() => {
    if (!activeLesson) return [];
    const words = activeLesson.jumble.targetSentence.split(/\s+/);
    return [...words].sort((a, b) => a.localeCompare(b));
  }, [activeLesson]);

  function resetLessonProgress(newId: string) {
    setSelectedLessonId(newId);
    setStep(1);
    setPickedIndices([]);
    setJumbleChecked(null);
    setTransIdx(0);
    setTransAnswer('');
    setTransEval(null);
    setFreeText('');
    setFreeTurns([]);
    setFreeInteractionId(undefined);
    setError(null);
  }

  async function speakText(text: string) {
    setError(null);
    try {
      await playSpeechAudio({ text, apiKeyHeader });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Audio playback failed');
    }
  }

  async function handleGenerateCustomLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!customTopic.trim() || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

      const res = await fetch('/api/lesson/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          topic: customTopic.trim(),
          level,
          motherTongue,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create lesson');
      onAddCustomLesson(data.lesson);
      resetLessonProgress(data.lesson.id);
      setCustomTopic('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Lesson creation failed');
    } finally {
      setGenerating(false);
    }
  }

  function checkJumble() {
    if (!activeLesson) return;
    const built = pickedIndices.map((idx) => shuffledWords[idx]).join(' ');
    const isMatch =
      built.trim().toLowerCase() === activeLesson.jumble.targetSentence.trim().toLowerCase();
    setJumbleChecked(isMatch);
  }

  async function submitTranslation(audio?: { base64: string; mimeType: string }) {
    if (!activeLesson) return;
    const item = activeLesson.translations[transIdx];
    if (!item) return;
    setEvaluatingTrans(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

      const res = await fetch('/api/lesson/evaluate-translation', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sourcePrompt: item.prompt[motherTongue],
          expectedMeaning: item.expectedMeaning,
          userAnswer: audio ? undefined : transAnswer,
          audioBase64: audio?.base64,
          audioMimeType: audio?.mimeType,
          motherTongue,
          level,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Evaluation failed');
      setTransEval(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Translation check failed');
    } finally {
      setEvaluatingTrans(false);
    }
  }

  async function submitFreeSpeaking(audio?: { base64: string; mimeType: string }) {
    if (!activeLesson) return;
    setEvaluatingFree(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;

      const res = await fetch('/api/tutor/turn', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: audio ? undefined : freeText,
          audioBase64: audio?.base64,
          audioMimeType: audio?.mimeType,
          motherTongue,
          level,
          mode: 'lesson',
          scenarioContext: `Free speaking topic: ${activeLesson.speakingPrompt.topic}. Question: ${activeLesson.speakingPrompt.question}`,
          previousInteractionId: freeInteractionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Speaking evaluation failed');
      const result = data as TutorTurnResult;
      setFreeInteractionId(result.interactionId);
      setFreeTurns((prev) => [
        ...prev,
        { userText: result.userTranscript || freeText || '(Voice answer)', result },
      ]);
      setFreeText('');
      void speakText(`${result.reply} ${result.followUpQuestion}`.trim());
      onCompleteLesson(activeLesson.id, result.fluencyScore || 85);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Speaking evaluation failed');
    } finally {
      setEvaluatingFree(false);
    }
  }

  async function toggleMic(kind: 'trans' | 'free') {
    const isRec = kind === 'trans' ? recordingTrans : recordingFree;
    if (!isRec) {
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        recorderRef.current = rec;
        if (kind === 'trans') setRecordingTrans(true);
        else setRecordingFree(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Mic access denied');
      }
    } else {
      if (kind === 'trans') setRecordingTrans(false);
      else setRecordingFree(false);
      const audio = await recorderRef.current?.stop();
      if (audio) {
        if (kind === 'trans') await submitTranslation(audio);
        else await submitFreeSpeaking(audio);
      }
    }
  }

  if (!activeLesson) return null;

  const currentTranslation = activeLesson.translations[transIdx];

  return (
    <div className="space-y-5 min-w-0 w-full">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 w-full overflow-hidden lg:col-span-2 rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Basic to Advance Daily Path
            </h2>
            <span className="shrink-0 whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400">
              {completedIds.length}/{lessons.length} Completed
            </span>
          </div>
          <div className="flex w-full max-w-full gap-2.5 overflow-x-auto pb-2">
            {lessons.map((l) => {
              const isSelected = l.id === activeLesson.id;
              const isDone = completedIds.includes(l.id);
              const levelBadge =
                l.level === 'Beginner' ? 'Basic' : l.level === 'Intermediate' ? 'Inter' : 'Advance';
              return (
                <button
                  key={l.id}
                  onClick={() => resetLessonProgress(l.id)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2.5 text-left transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                    <span>Day {l.day}</span>
                    <div className="flex items-center gap-1">
                      <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {levelBadge}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                  </div>
                  <div className="mt-0.5 max-w-[165px] truncate text-xs font-medium">{l.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleGenerateCustomLesson}
          className="min-w-0 w-full rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-4 sm:p-5"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Plus className="h-3.5 w-3.5" />
            Custom Lesson Topic
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Create a 5-step lesson on any real-world topic you want to practice.
          </p>
          <div className="mt-3 flex gap-2 min-w-0">
            <input
              value={customTopic}
              onChange={(e) => setCustomTopic(e.target.value)}
              placeholder="e.g., Doctor visit, Market, Interview"
              className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <button
              type="submit"
              disabled={generating || !customTopic.trim()}
              className="shrink-0 rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50"
            >
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Build'}
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {['Self Intro', 'Doctor Visit', 'Shopping', 'Phone Call', 'Job Interview'].map(
              (chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setCustomTopic(chip)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-indigo-500"
                >
                  {chip}
                </button>
              ),
            )}
          </div>
        </form>
      </div>

      {/* 5-Step Progress Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-2">
        {[
          { num: 1, label: '1. Grammar' },
          { num: 2, label: '2. Jumble' },
          { num: 3, label: '3. Translate' },
          { num: 4, label: '4. Speak' },
          { num: 5, label: '5. Summary' },
        ].map((s) => (
          <button
            key={s.num}
            onClick={() => setStep(s.num as 1 | 2 | 3 | 4 | 5)}
            className={`rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
              s.num === 5 ? 'col-span-2 sm:col-span-1' : ''
            } ${
              step === s.num
                ? 'bg-indigo-700 text-white'
                : step > s.num
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-slate-50 text-slate-600 hover:text-slate-900 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Step Content Card */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-4 sm:p-6">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                {activeLesson.level} • {activeLesson.durationMinutes} min
              </span>
              <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                {activeLesson.title}
              </h3>
            </div>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Sentence Pattern
              </div>
              <div className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                {activeLesson.patternFormula}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {activeLesson.patternDescription[motherTongue]}
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Listen & Repeat Examples
              </div>
              {activeLesson.examples.map((ex, i) => (
                <div
                  key={i}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {ex.english}
                    </div>
                    {motherTongue !== 'english' && (
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {motherTongue === 'gujarati' ? ex.gujarati : ex.hindi}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => speakText(ex.english)}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    Listen
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setStep(2)}
                className="flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                Next: Listening & Jumble <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Step 2: Listen & Build the Sentence
              </h3>
              <button
                onClick={() => speakText(activeLesson.jumble.targetSentence)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
              >
                <Volume2 className="h-4 w-4" />
                Hear Target Sentence
              </button>
            </div>

            <p className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-4 text-sm text-slate-700 dark:text-slate-200">
              {activeLesson.jumble.prompt[motherTongue]}
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                Hint: {activeLesson.jumble.hint}
              </span>
            </p>

            <div className="min-h-[64px] flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-950 p-4">
              {pickedIndices.length === 0 ? (
                <span className="text-sm text-slate-400">
                  Tap the words below in the correct order...
                </span>
              ) : (
                pickedIndices.map((wordIdx, pos) => (
                  <button
                    key={`${wordIdx}-${pos}`}
                    onClick={() => {
                      setPickedIndices((prev) => prev.filter((_, p) => p !== pos));
                      setJumbleChecked(null);
                    }}
                    className="rounded-lg bg-indigo-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-800"
                  >
                    {shuffledWords[wordIdx]}
                  </button>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {shuffledWords.map((word, idx) => {
                const used = pickedIndices.includes(idx);
                return (
                  <button
                    key={`${word}-${idx}`}
                    disabled={used}
                    onClick={() => {
                      setPickedIndices((prev) => [...prev, idx]);
                      setJumbleChecked(null);
                    }}
                    className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                      used
                        ? 'border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                        : 'border-slate-300 bg-white text-slate-800 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {word}
                  </button>
                );
              })}
            </div>

            {jumbleChecked !== null && (
              <div
                className={`rounded-lg p-3.5 text-sm font-medium ${
                  jumbleChecked
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : 'border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
                }`}
              >
                {jumbleChecked
                  ? 'Correct! You arranged the sentence accurately.'
                  : `Target sentence: "${activeLesson.jumble.targetSentence}"`}
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setPickedIndices([]);
                    setJumbleChecked(null);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-4 w-4" /> Reset
                </button>
                <button
                  onClick={checkJumble}
                  disabled={pickedIndices.length === 0}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
                >
                  Check Order
                </button>
              </div>
              <button
                onClick={() => setStep(3)}
                className="flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                Next: Translation <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && currentTranslation && (
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Step 3: Speak or Type in English ({transIdx + 1}/{activeLesson.translations.length})
            </h3>

            <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                Translate into Natural English
              </div>
              <div className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                {currentTranslation.prompt[motherTongue]}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => toggleMic('trans')}
                disabled={evaluatingTrans}
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
                  recordingTrans
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {recordingTrans ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recordingTrans ? 'Stop & Check Audio' : 'Speak Answer'}
              </button>

              <input
                value={transAnswer}
                onChange={(e) => setTransAnswer(e.target.value)}
                placeholder="Or type your English sentence here..."
                className="w-full sm:w-auto sm:flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />

              <button
                onClick={() => submitTranslation()}
                disabled={evaluatingTrans || !transAnswer.trim()}
                className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-40"
              >
                {evaluatingTrans ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}
              </button>
            </div>

            {transEval && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                      transEval.isCorrect
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    }`}
                  >
                    Score: {transEval.score}/100
                  </span>
                  <button
                    onClick={() => speakText(transEval.correctedSentence)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:underline"
                  >
                    <Volume2 className="h-4 w-4" /> Hear Best Phrasing
                  </button>
                </div>
                <div className="text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    Your English:{' '}
                  </span>
                  {transEval.userTranscript}
                </div>
                <div className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  Suggested: {transEval.correctedSentence}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{transEval.feedback}</p>
                <p className="text-xs text-amber-800 dark:text-amber-200">
                  {transEval.nativeExplanation}
                </p>
              </div>
            )}

            <div className="flex justify-between">
              {transIdx + 1 < activeLesson.translations.length ? (
                <button
                  onClick={() => {
                    setTransIdx((i) => i + 1);
                    setTransAnswer('');
                    setTransEval(null);
                  }}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Next Prompt
                </button>
              ) : (
                <div />
              )}
              <button
                onClick={() => setStep(4)}
                className="flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
              >
                Next: Free Speaking <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Step 4: Guided Q&A Speaking — {activeLesson.speakingPrompt.topic}
            </h3>

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10 p-5 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {activeLesson.speakingPrompt.question}
                </p>
                <button
                  onClick={() => speakText(activeLesson.speakingPrompt.question)}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-indigo-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
              {motherTongue !== 'english' && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {motherTongue === 'gujarati'
                    ? activeLesson.speakingPrompt.gujaratiHint
                    : activeLesson.speakingPrompt.hindiHint}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Key words:
                </span>
                {activeLesson.speakingPrompt.targetWords.map((w) => (
                  <span
                    key={w}
                    className="rounded-md border border-indigo-200 bg-white px-2 py-0.5 text-xs font-medium text-indigo-800 dark:border-indigo-500/30 dark:bg-slate-900 dark:text-indigo-200"
                  >
                    {w}
                  </span>
                ))}
              </div>
            </div>

            {freeTurns.length > 0 && (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-4 max-h-72 overflow-y-auto">
                {freeTurns.map((turn, idx) => (
                  <div
                    key={idx}
                    className="space-y-1.5 border-b border-slate-200 dark:border-slate-800 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="text-xs text-slate-700 dark:text-slate-200">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">You: </span>
                      {turn.userText}
                    </div>
                    {turn.result.correction.hasError && (
                      <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
                        <span className="font-semibold">Correction: </span>
                        {turn.result.correction.corrected}
                      </div>
                    )}
                    <div className="text-xs text-slate-700 dark:text-slate-200 space-y-0.5">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">Coach: </span>
                        {turn.result.reply}{' '}
                        <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                          {turn.result.followUpQuestion}
                        </span>
                      </div>
                      {motherTongue !== 'english' && turn.result.followUpQuestionNative && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {turn.result.followUpQuestionNative}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => toggleMic('free')}
                disabled={evaluatingFree}
                className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${
                  recordingFree
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {recordingFree ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {recordingFree
                  ? 'Stop & Send'
                  : freeTurns.length > 0
                    ? 'Answer Follow-Up by Voice'
                    : 'Record Answer'}
              </button>

              <textarea
                rows={2}
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder={
                  freeTurns.length > 0
                    ? 'Reply to the follow-up question...'
                    : 'Or type 3-4 sentences here...'
                }
                className="w-full sm:w-auto sm:flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />

              <button
                onClick={() => submitFreeSpeaking()}
                disabled={evaluatingFree || !freeText.trim()}
                className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-40"
              >
                {evaluatingFree ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send & Check'}
              </button>
            </div>

            {freeTurns.length > 0 && (
              <div className="flex justify-end">
                <button
                  onClick={() => setStep(5)}
                  className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  View Lesson Summary <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5 text-center py-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
              <Award className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">Lesson Complete</h3>
            {freeTurns.length > 0 ? (
              (() => {
                const lastTurn = freeTurns[freeTurns.length - 1].result;
                return (
                  <div className="mx-auto max-w-2xl space-y-3 text-left rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                        Fluency Score ({freeTurns.length} speaking turns)
                      </span>
                      <span className="text-2xl font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                        {lastTurn.fluencyScore}/100
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{lastTurn.reply}</p>
                    {lastTurn.correction.hasError && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
                        <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                          Polished Version:
                        </div>
                        <div className="mt-1 text-slate-900 dark:text-white">
                          {lastTurn.correction.corrected}
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-amber-800 dark:text-amber-200">{lastTurn.nativeTip}</p>
                  </div>
                );
              })()
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Complete Step 4 speaking practice to view your personalized lesson summary.
              </p>
            )}
            <button
              onClick={() => {
                if (freeTurns.length === 0) onCompleteLesson(activeLesson.id, 85);
                setStep(1);
              }}
              className="rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              Practice Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
