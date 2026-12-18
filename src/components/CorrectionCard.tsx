import { BookmarkPlus, CheckCircle2, Volume2 } from 'lucide-react';
import type { TutorTurnResult } from '../types';

interface CorrectionCardProps {
  turnData: TutorTurnResult;
  saved?: boolean;
  onSave?: () => void;
  onPlayPhrase?: (phrase: string) => void;
}

export function CorrectionCard({ turnData, saved, onSave, onPlayPhrase }: CorrectionCardProps) {
  const wrongText = turnData.correction.wrong || turnData.correction.original;
  const rightText = turnData.correction.right || turnData.correction.corrected;
  const explanationGu = turnData.correction.explanation_gu || turnData.correction.explanation;

  return (
    <div className="glass-bento w-full max-w-xl rounded-2xl p-3.5 text-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 border border-indigo-400/35 px-2.5 py-0.5 font-semibold tabular-nums text-indigo-700 dark:text-cyan-200">
            Fluency {turnData.fluencyScore}/100
          </span>
          <span className="rounded-full bg-amber-500/12 border border-amber-400/30 px-2.5 py-0.5 font-semibold text-amber-800 dark:text-amber-200">
            {turnData.correction.ruleTag}
          </span>
        </div>

        {turnData.correction.hasError && onSave && (
          <button
            type="button"
            disabled={saved}
            onClick={onSave}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2.5 py-1 font-semibold text-indigo-700 dark:text-cyan-200 hover:opacity-90 disabled:opacity-50"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            {saved ? 'Saved' : 'Save'}
          </button>
        )}
      </div>

      {turnData.correction.hasError ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <div
            className="rounded-xl p-2.5 border"
            style={{ background: 'var(--err-bg)', borderColor: 'var(--err-border)' }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider mb-1 text-[var(--err-text)]">
              Wrong
            </div>
            <div className="line-through decoration-2 text-[var(--err-text)] font-medium">
              {wrongText}
            </div>
          </div>

          <div
            className="rounded-xl p-2.5 border"
            style={{ background: 'var(--ok-bg)', borderColor: 'var(--ok-border)' }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1 text-[var(--ok-text)]">
              <CheckCircle2 className="h-3 w-3" /> Better English
            </div>
            <div className="text-[var(--ok-text)] font-semibold">{rightText}</div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 font-semibold text-[var(--ok-text)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Clean & natural — zero grammar errors!
        </div>
      )}

      {explanationGu && (
        <div
          className="rounded-xl border px-3 py-2 text-[var(--text-primary)] leading-relaxed"
          style={{ background: 'var(--explain-bg)', borderColor: 'var(--explain-border)' }}
        >
          <span className="font-semibold">સમજૂતી: </span>
          {explanationGu}
        </div>
      )}

      {turnData.betterPhrases?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[var(--text-muted)] font-semibold">Level-up phrases:</span>
          {turnData.betterPhrases.map((phrase, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onPlayPhrase?.(phrase)}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            >
              <Volume2 className="h-3 w-3 text-indigo-500 dark:text-cyan-400" />
              {phrase}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
