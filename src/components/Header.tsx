import { Moon, Radio, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { LanguageSwitch } from './LanguageSwitch';
import type { LanguageMode } from '../hooks/useSpeechRecognition';

interface HeaderProps {
  title: string;
  micWarm: boolean;
  languageMode: LanguageMode;
  onLanguageModeChange: (mode: LanguageMode) => void;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  voiceGender: 'female' | 'male';
  onVoiceGenderChange: (gender: 'female' | 'male') => void;
  gujaratiVoice: string;
  onGujaratiVoiceChange: (voice: string) => void;
  englishVoice: string;
  onEnglishVoiceChange: (voice: string) => void;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  subMode: 'coach' | 'live';
  onSubModeChange: (mode: 'coach' | 'live') => void;
  onResetChat: () => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  turnsCount?: number;
  avgScore?: number;
}

export function Header({
  title,
  micWarm,
  languageMode,
  onLanguageModeChange,
  autoSpeak,
  onToggleAutoSpeak,
  voiceGender,
  onVoiceGenderChange,
  gujaratiVoice,
  onGujaratiVoiceChange,
  englishVoice,
  onEnglishVoiceChange,
  playbackRate,
  onPlaybackRateChange,
  subMode,
  onSubModeChange,
  onResetChat,
  theme,
  onToggleTheme,
  turnsCount = 0,
  avgScore = 0,
}: HeaderProps) {
  return (
    <header className="glass-panel rounded-2xl px-3.5 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center text-xs font-extrabold text-white shadow-sm"
          style={{ background: 'var(--orb-idle)' }}
        >
          EC
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {title}
            </h2>
            {micWarm && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-[var(--ok-text)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Mic Ready
              </span>
            )}
            {turnsCount > 0 && (
              <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--text-secondary)]">
                {turnsCount} turns • {avgScore}/100
              </span>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-muted)] truncate">
            Sophia • Gujarat & Indian English Neural Voices
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
        <LanguageSwitch value={languageMode} onChange={onLanguageModeChange} />

        <button
          type="button"
          onClick={onToggleAutoSpeak}
          aria-pressed={autoSpeak}
          title={autoSpeak ? 'Mute auto voice' : 'Enable auto voice'}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
            autoSpeak
              ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
              : 'border-[var(--border-glass)] bg-[var(--surface-glass-strong)] text-[var(--text-muted)]'
          }`}
        >
          {autoSpeak ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">{autoSpeak ? 'Voice On' : 'Muted'}</span>
        </button>

        <div
          role="group"
          aria-label="Tutor voice gender"
          className="inline-flex rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-0.5"
        >
          <button
            type="button"
            aria-pressed={voiceGender === 'female'}
            onClick={() => onVoiceGenderChange('female')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              voiceGender === 'female'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Female
          </button>
          <button
            type="button"
            aria-pressed={voiceGender === 'male'}
            onClick={() => onVoiceGenderChange('male')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              voiceGender === 'male'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Male
          </button>
        </div>

        <select
          aria-label="Gujarati voice library"
          title="Gujarati Voice (ગુજરાતી અવાજ)"
          value={gujaratiVoice}
          onChange={(e) => onGujaratiVoiceChange(e.target.value)}
          className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value="gu-IN-DhwaniNeural">ગુજરાતી: Dhwani (Female)</option>
          <option value="gu-IN-NiranjanNeural">ગુજરાતી: Niranjan (Male)</option>
          <option value="gemini:gujarat-regional">ગુજરાતી: Studio Sophia</option>
        </select>

        <select
          aria-label="English voice library"
          title="English Voice"
          value={englishVoice}
          onChange={(e) => onEnglishVoiceChange(e.target.value)}
          className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value="en-IN-NeerjaExpressiveNeural">EN: Neerja Expressive (India)</option>
          <option value="en-IN-NeerjaNeural">EN: Neerja (India)</option>
          <option value="en-IN-PrabhatNeural">EN: Prabhat (India Male)</option>
          <option value="en-US-AvaMultilingualNeural">EN: Ava (US Natural)</option>
          <option value="en-US-AriaNeural">EN: Aria (US)</option>
          <option value="en-GB-SoniaNeural">EN: Sonia (UK)</option>
          <option value="gemini:Kore">EN: Kore (Studio)</option>
          <option value="gemini:Aoede">EN: Aoede (Studio)</option>
          <option value="gemini:Puck">EN: Puck (Studio)</option>
        </select>

        <select
          aria-label="Voice speed"
          value={playbackRate}
          onChange={(e) => onPlaybackRateChange(Number(e.target.value))}
          className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)]"
        >
          <option value={0.85}>0.85x</option>
          <option value={1}>1.0x</option>
          <option value={1.15}>1.15x</option>
        </select>

        {subMode === 'coach' && (
          <button
            type="button"
            onClick={onResetChat}
            title="New conversation"
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}

        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        )}

        <div className="flex rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-0.5">
          <button
            type="button"
            onClick={() => onSubModeChange('coach')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              subMode === 'coach'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Tutor
          </button>
          <button
            type="button"
            onClick={() => onSubModeChange('live')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              subMode === 'live'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Radio className="h-3 w-3" />
            Call
          </button>
        </div>
      </div>
    </header>
  );
}
