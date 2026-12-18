import { useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Download,
  Loader2,
  Mic,
  MicOff,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel, SavedMistake } from '../types';
import { VoiceRecorder, playSpeechAudio } from '../lib/audio';

interface Props {
  mistakes: SavedMistake[];
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  apiKeyHeader?: string;
  onRemoveMistake: (id: string) => void;
}

export function MistakeVault({
  mistakes,
  motherTongue,
  level,
  apiKeyHeader,
  onRemoveMistake,
}: Props) {
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [query, setQuery] = useState<string>('');
  const [practicingId, setPracticingId] = useState<string | null>(null);
  const [recordingId, setRecordingId] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [masteredMap, setMasteredMap] = useState<
    Record<string, { score: number; feedback: string }>
  >({});
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);

  const tags = useMemo(() => {
    const set = new Set(mistakes.map((m) => m.ruleTag).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [mistakes]);

  const visibleMistakes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mistakes.filter((m) => {
      const tagMatch = selectedTag === 'All' || m.ruleTag === selectedTag;
      const textMatch =
        !q ||
        m.original.toLowerCase().includes(q) ||
        m.corrected.toLowerCase().includes(q) ||
        m.ruleTag.toLowerCase().includes(q);
      return tagMatch && textMatch;
    });
  }, [mistakes, selectedTag, query]);

  function exportNotes() {
    if (mistakes.length === 0) return;
    const content = mistakes
      .map(
        (m, i) =>
          `${i + 1}. [${m.ruleTag}]\n   Avoid: ${m.original}\n   Better: ${m.corrected}\n   Note: ${m.explanation}`,
      )
      .join('\n\n');
    const blob = new Blob([`Eye Connect — Mistake Notebook\n\n${content}`], {
      type: 'text/plain',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'eye-connect-mistake-notebook.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function toggleSpeakRetry(m: SavedMistake) {
    setError(null);
    if (recordingId !== m.id) {
      try {
        const rec = new VoiceRecorder();
        await rec.start();
        recorderRef.current = rec;
        setRecordingId(m.id);
        setPracticingId(m.id);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Microphone permission denied');
      }
    } else {
      setRecordingId(null);
      setCheckingId(m.id);
      try {
        const audio = await recorderRef.current?.stop();
        if (audio) {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (apiKeyHeader) headers['x-gemini-api-key'] = apiKeyHeader;
          const res = await fetch('/api/lesson/evaluate-translation', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              sourcePrompt: `Repeat the corrected sentence naturally: ${m.corrected}`,
              expectedMeaning: m.corrected,
              audioBase64: audio.base64,
              audioMimeType: audio.mimeType,
              motherTongue,
              level,
            }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Verification failed');
          setMasteredMap((prev) => ({
            ...prev,
            [m.id]: { score: data.score || 90, feedback: data.feedback || 'Great retry!' },
          }));
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not check retry');
      } finally {
        setCheckingId(null);
      }
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <BookMarked className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Mistake Notebook
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Saved Corrections & Drills
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Listen to natural phrasings and speak them aloud to reinforce correct grammar.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
              {Object.keys(masteredMap).length} Mastered Today
            </span>
            {mistakes.length > 0 && (
              <button
                onClick={exportNotes}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Export Notes
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <button
                key={tag}
                onClick={() => setSelectedTag(tag)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  selectedTag === tag
                    ? 'bg-indigo-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {mistakes.length > 0 && (
            <div className="relative w-full sm:w-56">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search corrections..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {visibleMistakes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          No saved corrections yet. Practice with your Speaking Partner and click{' '}
          <span className="font-semibold text-indigo-700 dark:text-indigo-300">
            Save Correction
          </span>{' '}
          on any note.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleMistakes.map((m) => {
            const mastered = masteredMap[m.id];
            const isRec = recordingId === m.id;
            const isChecking = checkingId === m.id;
            return (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {m.ruleTag}
                    </span>
                    {mastered && (
                      <span className="flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> {mastered.score}%
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => onRemoveMistake(m.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs dark:border-rose-500/30 dark:bg-rose-500/10">
                  <div className="font-semibold text-rose-700 dark:text-rose-300">Instead of:</div>
                  <div className="mt-0.5 text-slate-800 dark:text-slate-200">{m.original}</div>
                </div>

                <div className="flex items-start justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div>
                    <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Better phrasing:
                    </div>
                    <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                      {m.corrected}
                    </div>
                  </div>
                  <button
                    onClick={() => void playSpeechAudio({ text: m.corrected, apiKeyHeader })}
                    className="shrink-0 rounded-lg border border-emerald-200 bg-white p-2 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-emerald-500/20"
                    title="Hear pronunciation"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300">{m.explanation}</p>

                <div className="flex items-center justify-between pt-1">
                  <button
                    onClick={() => void toggleSpeakRetry(m)}
                    disabled={isChecking}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                      isRec
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'border border-slate-300 bg-white text-slate-800 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-indigo-400 dark:hover:text-white'
                    }`}
                  >
                    {isChecking ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isRec ? (
                      <MicOff className="h-3.5 w-3.5" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" />
                    )}
                    {isChecking
                      ? 'Checking...'
                      : isRec
                        ? 'Stop & Check'
                        : practicingId === m.id && mastered
                          ? 'Practice Again'
                          : 'Speak It Right'}
                  </button>
                  {mastered && (
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-300 max-w-[55%] truncate">
                      {mastered.feedback}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
