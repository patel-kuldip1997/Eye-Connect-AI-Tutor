export type VoiceState = 'idle' | 'listening' | 'thinking' | 'speaking';

interface WaveformProps {
  bars: number[];
  state: VoiceState;
}

export function Waveform({ bars, state }: WaveformProps) {
  return (
    <div
      aria-hidden="true"
      className="flex h-10 items-center justify-center gap-1 select-none px-3 py-1 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)]"
    >
      {bars.map((level, idx) => {
        const isListening = state === 'listening';
        const isSpeaking = state === 'speaking';
        const isThinking = state === 'thinking';

        const heightPx = isListening
          ? Math.max(5, Math.round(level * 30))
          : isSpeaking
            ? 12 + (idx % 5) * 4
            : isThinking
              ? 8 + ((idx + 1) % 3) * 4
              : 5;

        return (
          <span
            key={idx}
            style={{
              height: `${heightPx}px`,
              animationDelay: isSpeaking ? `${idx * 0.055}s` : undefined,
            }}
            className={`w-1 rounded-full transition-[height] duration-75 ${
              isListening
                ? 'bg-gradient-to-t from-rose-500 to-cyan-400'
                : isSpeaking
                  ? 'voice-bar bg-gradient-to-t from-emerald-500 to-cyan-400'
                  : isThinking
                    ? 'bg-gradient-to-t from-amber-400 to-indigo-400 animate-pulse'
                    : 'bg-slate-400/35 dark:bg-slate-500/45'
            }`}
          />
        );
      })}
    </div>
  );
}
