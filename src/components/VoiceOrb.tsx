import { Loader2, Mic, MicOff, Volume2 } from 'lucide-react';
import type { VoiceState } from './Waveform';

interface VoiceOrbProps {
  state: VoiceState;
  audioLevel: number;
  onClick: () => void;
}

export function VoiceOrb({ state, audioLevel, onClick }: VoiceOrbProps) {
  // React orb scale directly to real microphone RMS level while listening
  const dynamicScale = state === 'listening' ? 1 + Math.min(0.3, audioLevel * 0.3) : 1;

  const orbBg =
    state === 'listening'
      ? 'var(--orb-listening)'
      : state === 'thinking'
        ? 'var(--orb-thinking)'
        : state === 'speaking'
          ? 'var(--orb-speaking)'
          : 'var(--orb-idle)';

  const orbGlow =
    state === 'listening'
      ? 'var(--orb-listening-glow)'
      : state === 'thinking'
        ? 'var(--orb-thinking-glow)'
        : state === 'speaking'
          ? 'var(--orb-speaking-glow)'
          : 'var(--orb-idle-glow)';

  const ariaLabel =
    state === 'listening'
      ? 'Stop listening and send voice'
      : state === 'speaking'
        ? 'Interrupt Sophia and start listening'
        : state === 'thinking'
          ? 'Cancel reply and start listening'
          : 'Tap to speak with Sophia';

  return (
    <div className="relative flex items-center justify-center py-1">
      {/* Holographic rotating outer aura ring */}
      <span
        aria-hidden="true"
        style={{
          background:
            state === 'listening'
              ? 'conic-gradient(from 0deg, #f43f5e, #7c3aed, #06b6d4, #f43f5e)'
              : state === 'speaking'
                ? 'conic-gradient(from 0deg, #10b981, #06b6d4, #34d399, #10b981)'
                : state === 'thinking'
                  ? 'conic-gradient(from 0deg, #f59e0b, #6366f1, #ec4899, #f59e0b)'
                  : 'conic-gradient(from 0deg, #818cf8, #06b6d4, #c084fc, #818cf8)',
        }}
        className={`pointer-events-none absolute -inset-2.5 rounded-full opacity-60 blur-[8px] transition-opacity ${
          state === 'thinking' || state === 'listening' ? 'orb-thinking-ring opacity-90' : ''
        }`}
      />

      {/* Audio-reactive shockwave ring while user speaks */}
      {state === 'listening' && (
        <span
          aria-hidden="true"
          style={{ transform: `scale(${(1.15 + audioLevel * 0.48).toFixed(3)})` }}
          className="pointer-events-none absolute inset-0 rounded-full border border-rose-400/55 bg-rose-500/20 blur-[2px] transition-transform duration-75"
        />
      )}

      {state === 'speaking' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full border border-emerald-400/45 bg-emerald-400/15 animate-ping"
        />
      )}

      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        style={{
          background: orbBg,
          boxShadow: orbGlow,
          transform: `scale(${dynamicScale.toFixed(3)})`,
        }}
        className={`relative flex h-18 w-18 sm:h-20 sm:w-20 items-center justify-center rounded-full text-white border border-white/35 transition-transform duration-75 cursor-pointer select-none overflow-hidden ${
          state === 'idle' ? 'orb-idle-breathe hover:brightness-110' : ''
        }`}
      >
        {/* 2027 Liquid Glass specular dome highlight */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 top-1 h-6 rounded-full bg-gradient-to-b from-white/55 to-transparent"
        />

        <span className="relative z-10 flex items-center justify-center">
          {state === 'listening' ? (
            <MicOff className="h-7 w-7 drop-shadow-md" />
          ) : state === 'thinking' ? (
            <Loader2 className="h-7 w-7 animate-spin drop-shadow-md" />
          ) : state === 'speaking' ? (
            <Volume2 className="h-7 w-7 drop-shadow-md" />
          ) : (
            <Mic className="h-7 w-7 drop-shadow-md" />
          )}
        </span>
      </button>
    </div>
  );
}
