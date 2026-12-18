import { useMemo, useRef, useState } from 'react';
import {
  AudioLines,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  Play,
  Volume2,
  Zap,
} from 'lucide-react';
import type {
  CommonFixDrill,
  MotherTongue,
  ProficiencyLevel,
  PronunciationDrill,
  ShadowingEvaluation,
} from '../types';
import { VoiceRecorder, playSpeechAudio, speakInstantLocal } from '../lib/audio';

interface Props {
  drills: PronunciationDrill[];
  fixDrills: CommonFixDrill[];
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  onScoreRecorded: (score: number, xpEarned: number) => void;
}

export function PronunciationStudio({
  drills,
  fixDrills,
  motherTongue,
  level,
  apiKeyHeader,
  onScoreRecorded,
}: Props) {
  const [mode, setMode] = useState<'shadowing' | 'reflex'>('shadowing');
  const [selectedId, setSelectedId] = useState<string>(drills[0]?.id || '');
  const [useCustom, setUseCustom] = useState(false);
  const [customSentence, setCustomSentence] = useState('');
  const [recording, setRecording] = useState(false);
  const [checking, setChecking] = useState(false);
  const [evalResult, setEvalResult] = useState<ShadowingEvaluation | null>(null);
  const [selectedWordTip, setSelectedWordTip] = useState<{ word: string; tip: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reflex fixer state
  const [fixIdx, setFixIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [reflexRecording, setReflexRecording] = useState(false);
  const [reflexFeedback, setReflexFeedback] = useState<{
    score: number;
    transcript: string;
    feedback: string;
  } | null>(null);

  const recorderRef = useRef<VoiceRecorder | null>(null);

  const activeDrill = useMemo(
    () => drills.find((d) => d.id === selectedId) || drills[0],
    [drills, selectedId],
  );

  const activeFix = fixDrills[fixIdx];
  const targetSentence = useCustom
    ? customSentence.trim()
    : activeDrill?.targetSentence || '';

  async function listenText(text: string, rate = 1) {
    if (!text) return;
    setError(null);
    try {
      await playSpeechAudio({
        text,
        apiKeyHeader,
        playbackRate: rate,
        style: 'crystal clear standard English pronunciation for learners',
      });
    } catch {
      speakInstantLocal({ text, playbackRate: rate });
    }
  }

  async function toggleShadowRecord() {
    setError(null);
    if (!targetSentence) {
      setError('Enter a sentence to practice first.');
      return;
    }

    if (!recording) {
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        recorderRef.current = rec;
        setRecording(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Microphone permission denied');
      }
    } else {
      setRecording(false);
      setChecking(true);
      setSelectedWordTip(null);
      try {
        const audio = await recorderRef.current?.stop();
        if (audio) {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;
          const res = await fetch('/api/pronunciation/evaluate', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              targetSentence,
              focusArea: useCustom ? 'Custom Clarity' : activeDrill?.focusArea || 'Clarity',
              audioBase64: audio.base64,
              audioMimeType: audio.mimeType,
              motherTongue,
              level,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Pronunciation check failed');
          const result = data as ShadowingEvaluation;
          setEvalResult(result);
          onScoreRecorded(result.overallScore, 20);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not evaluate recording');
      } finally {
        setChecking(false);
      }
    }
  }

  async function toggleReflexSpeak() {
    if (!activeFix) return;
    setError(null);
    if (!reflexRecording) {
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        recorderRef.current = rec;
        setReflexRecording(true);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Microphone permission denied');
      }
    } else {
      setReflexRecording(false);
      setChecking(true);
      try {
        const audio = await recorderRef.current?.stop();
        if (audio) {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;
          const res = await fetch('/api/lesson/evaluate-translation', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              sourcePrompt: `Fix this common mistake naturally: "${activeFix.avoidPhrase}"`,
              expectedMeaning: activeFix.naturalPhrase,
              audioBase64: audio.base64,
              audioMimeType: audio.mimeType,
              motherTongue,
              level,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Check failed');
          setReflexFeedback({
            score: data.score || 85,
            transcript: data.userTranscript || '',
            feedback: data.feedback || '',
          });
          setRevealed(true);
          onScoreRecorded(data.score || 85, 15);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not verify speech');
      } finally {
        setChecking(false);
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <AudioLines className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Pronunciation & Reflex Studio
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {mode === 'shadowing'
                ? 'Shadowing & Word-by-Word Clarity Drills'
                : 'Think-in-English Rapid Mistake Fixer'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {mode === 'shadowing'
                ? 'Listen at 0.85x or 1.0x speed, mimic the rhythm aloud, and inspect clarity on every word.'
                : 'Break common translation habits quickly by speaking the natural English phrasing aloud.'}
            </p>
          </div>

          <div className="flex w-full sm:w-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => setMode('shadowing')}
              className={`flex-1 sm:flex-none rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === 'shadowing'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Shadowing Lab
            </button>
            <button
              onClick={() => setMode('reflex')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                mode === 'reflex'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              Common Traps
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {mode === 'shadowing' ? (
        <div className="space-y-5">
          {/* Drill Selector */}
          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Sound & Rhythm Drills
              </span>
              <button
                onClick={() => {
                  setUseCustom((v) => !v);
                  setEvalResult(null);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  useCustom
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {useCustom ? 'Using Custom Sentence' : '+ Practice Any Word/Sentence'}
              </button>
            </div>

            {!useCustom ? (
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {drills.map((d) => {
                  const active = d.id === activeDrill?.id;
                  return (
                    <button
                      key={d.id}
                      onClick={() => {
                        setSelectedId(d.id);
                        setEvalResult(null);
                        setSelectedWordTip(null);
                      }}
                      className={`rounded-lg border p-3.5 text-left transition ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 text-slate-900 dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                        {d.focusArea}
                      </div>
                      <div className="mt-1 text-sm font-bold">{d.title}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <input
                value={customSentence}
                onChange={(e) => setCustomSentence(e.target.value)}
                placeholder="Type any difficult English word or sentence to shadow..."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            )}

            {/* Practice Stage */}
            {(useCustom || activeDrill) && (
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 dark:border-indigo-500/30 dark:bg-indigo-500/10 p-5 space-y-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Read & Shadow This Sentence
                  </div>
                  <p className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                    {targetSentence || 'Enter your sentence above...'}
                  </p>
                  {!useCustom && activeDrill && (
                    <>
                      <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                        {activeDrill.phoneticGuide}
                      </p>
                      <p className="mt-1 text-xs text-amber-800 dark:text-amber-200">
                        {motherTongue === 'gujarati'
                          ? activeDrill.gujaratiTip
                          : motherTongue === 'hindi'
                            ? activeDrill.hindiTip
                            : activeDrill.englishTip}
                      </p>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => void listenText(targetSentence, 0.8)}
                    disabled={!targetSentence}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Play className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    Listen 0.8x (Slow)
                  </button>
                  <button
                    onClick={() => void listenText(targetSentence, 1)}
                    disabled={!targetSentence}
                    className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    Listen 1.0x (Normal)
                  </button>
                  <button
                    onClick={toggleShadowRecord}
                    disabled={checking || !targetSentence}
                    className={`w-full sm:w-auto flex items-center justify-center gap-2 rounded-lg px-5 py-2 text-xs font-bold transition ${
                      recording
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    } disabled:opacity-40`}
                  >
                    {checking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : recording ? (
                      <MicOff className="h-3.5 w-3.5" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                    {checking
                      ? 'Analyzing Clarity...'
                      : recording
                        ? 'Stop & Score'
                        : 'Record Shadowing'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Word-by-Word Evaluation */}
          {evalResult && (
            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Pronunciation & Rhythm Score
                  </span>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="text-3xl font-extrabold tabular-nums text-indigo-700 dark:text-indigo-300">
                      {evalResult.overallScore}/100
                    </span>
                    <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Pace: {evalResult.rhythmAndPace}
                    </span>
                  </div>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Heard: <span className="italic text-slate-700 dark:text-slate-200">"{evalResult.heardTranscript}"</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Word Clarity Breakdown (click any word to hear it):
                </div>
                <div className="flex flex-wrap gap-2">
                  {evalResult.wordResults.map((wr, idx) => {
                    const style =
                      wr.status === 'clear'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : wr.status === 'adjust'
                          ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200'
                          : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200';
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          void listenText(wr.word, 0.85);
                          setSelectedWordTip({
                            word: wr.word,
                            tip: wr.tip || 'Pronounced clearly!',
                          });
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition hover:opacity-90 ${style}`}
                      >
                        {wr.word}
                      </button>
                    );
                  })}
                </div>
                {selectedWordTip && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200">
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">
                      {selectedWordTip.word}:{' '}
                    </span>
                    {selectedWordTip.tip}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3.5 text-xs">
                  <div className="font-bold text-slate-800 dark:text-white mb-1">
                    Mouth & Stress Tip
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">{evalResult.mouthTip}</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 p-3.5 text-xs">
                  <div className="font-bold text-amber-900 dark:text-amber-200 mb-1">
                    Coach Feedback
                  </div>
                  <p className="text-amber-800 dark:text-amber-200">{evalResult.nativeFeedback}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Think-in-English Rapid Trap Fixer */
        activeFix && (
          <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                {activeFix.category} • Card {fixIdx + 1}/{fixDrills.length}
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setFixIdx((i) => (i - 1 + fixDrills.length) % fixDrills.length);
                    setRevealed(false);
                    setReflexFeedback(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Prev
                </button>
                <button
                  onClick={() => {
                    setFixIdx((i) => (i + 1) % fixDrills.length);
                    setRevealed(false);
                    setReflexFeedback(null);
                  }}
                  className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  Next Card
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 dark:border-rose-500/30 dark:bg-rose-500/10 p-5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                Common Mistake — Fix It Aloud in Natural English
              </div>
              <div className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                “{activeFix.avoidPhrase}”
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={toggleReflexSpeak}
                disabled={checking}
                className={`flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold ${
                  reflexRecording
                    ? 'bg-rose-600 text-white animate-pulse'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {checking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : reflexRecording ? (
                  <MicOff className="h-4 w-4" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
                {checking
                  ? 'Checking...'
                  : reflexRecording
                    ? 'Stop & Check'
                    : 'Speak Corrected Version'}
              </button>

              <button
                onClick={() => {
                  setRevealed(true);
                  void listenText(activeFix.naturalPhrase, 1);
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Reveal & Listen
              </button>
            </div>

            {reflexFeedback && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-4 text-xs space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Score: {reflexFeedback.score}/100
                </div>
                <div className="text-slate-700 dark:text-slate-300">
                  You said: "{reflexFeedback.transcript}"
                </div>
                <div className="text-slate-600 dark:text-slate-400">{reflexFeedback.feedback}</div>
              </div>
            )}

            {revealed && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10 p-5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Natural English
                </div>
                <div className="text-base font-bold text-slate-900 dark:text-white">
                  “{activeFix.naturalPhrase}”
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200">
                  {activeFix.explanation[motherTongue]}
                </p>
                <p className="text-xs italic text-slate-500 dark:text-slate-400">
                  Example: {activeFix.example}
                </p>
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
