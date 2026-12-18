import { Square } from 'lucide-react';
import type { VoiceState } from './Waveform';

interface StatusTextProps {
  state: VoiceState;
  firstTokenMs: number | null;
  micToAudioMs: number | null;
  onStop?: () => void;
}

const LABELS: Record<VoiceState, string> = {
  idle: 'Tap orb to talk to Sophia (English or ગુજરાતી)',
  listening: 'Listening... auto-sends ~1s after you stop',
  thinking: 'Sophia is thinking... tap orb to cancel',
  speaking: 'Sophia is speaking... tap orb to interrupt',
};

export function StatusText({ state, firstTokenMs, micToAudioMs, onStop }: StatusTextProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <div className="flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs font-semibold text-[var(--text-secondary)]">{LABELS[state]}</span>
        {(state === 'thinking' || state === 'speaking') && onStop && (
          <button
            type="button"
            onClick={onStop}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-[var(--err-text)] hover:bg-rose-500/20"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            Stop
          </button>
        )}
      </div>

      {(micToAudioMs !== null || firstTokenMs !== null) && (
        <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-0.5 text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
          {firstTokenMs !== null && <span>1st token: {firstTokenMs}ms</span>}
          {micToAudioMs !== null && <span>Mic→Audio: {micToAudioMs}ms</span>}
        </div>
      )}
    </div>
  );
}
