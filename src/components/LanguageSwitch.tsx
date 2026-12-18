import type { LanguageMode } from '../hooks/useSpeechRecognition';

interface LanguageSwitchProps {
  value: LanguageMode;
  onChange: (mode: LanguageMode) => void;
}

const OPTIONS: Array<{ value: LanguageMode; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'gu-IN', label: 'ગુજરાતી' },
  { value: 'en-IN', label: 'English' },
];

export function LanguageSwitch({ value, onChange }: LanguageSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Speech recognition and reply language"
      className="inline-flex rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              active
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
