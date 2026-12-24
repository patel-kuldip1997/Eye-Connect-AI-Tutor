import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Moon,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel, UserProgress } from '../types';
import { TELEGRAM_BOT_URL } from './layout/types';

interface Props {
  hasServerKey: boolean | null;
  localApiKey: string;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  theme: 'light' | 'dark';
  progress: UserProgress;
  avgFluency: number;
  onSaveApiKey: (key: string) => void;
  onChangeMotherTongue: (m: MotherTongue) => void;
  onChangeLevel: (l: ProficiencyLevel) => void;
  onToggleTheme: () => void;
  onResetProgress: () => void;
}

export function SettingsPage({
  hasServerKey,
  localApiKey,
  motherTongue,
  level,
  theme,
  progress,
  avgFluency,
  onSaveApiKey,
  onChangeMotherTongue,
  onChangeLevel,
  onToggleTheme,
  onResetProgress,
}: Props) {
  const [draftKey, setDraftKey] = useState(localApiKey);
  const [showKey, setShowKey] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [telegramStatus, setTelegramStatus] = useState<{
    configured: boolean;
    hasBotToken: boolean;
    hasWebhookSecret: boolean;
    hasGeminiKey: boolean;
  } | null>(null);
  const [telegramSetupMsg, setTelegramSetupMsg] = useState<string | null>(null);
  const [telegramSetupBusy, setTelegramSetupBusy] = useState(false);

  useEffect(() => {
    setDraftKey(localApiKey);
  }, [localApiKey]);

  useEffect(() => {
    fetch('/api/telegram/status')
      .then((r) => r.json())
      .then((d) => setTelegramStatus(d))
      .catch(() => setTelegramStatus(null));
  }, []);

  const keyReady = Boolean(hasServerKey || localApiKey.trim());

  function handleSaveKey(e: React.FormEvent) {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="space-y-5 max-w-4xl min-w-0 w-full">
      {/* Gemini AI API Key Settings */}
      <form onSubmit={handleSaveKey} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Gemini AI API Key
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Powers Sophia voice chat, Google Search answers &amp; speech scoring.
              </p>
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              keyReady
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {hasServerKey ? 'Server Key Active' : localApiKey ? 'Browser Key Saved' : 'Not Set'}
          </span>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--text-secondary)]">
            Override Gemini API Key (optional — stored only in your browser)
          </label>
          <div className="relative flex gap-2">
            <div className="relative flex-1 min-w-0">
              <input
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste your AIza... Gemini API key"
                className="w-full h-11 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] pl-3.5 pr-10 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                title={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="submit"
              className="genz-gradient-btn h-11 shrink-0 rounded-xl px-5 text-xs font-semibold"
            >
              Save Key
            </button>
          </div>
          {savedNotice && (
            <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              API key setting saved locally!
            </div>
          )}
          <p className="text-[11px] text-[var(--text-muted)]">
            Tip: For permanent cloud access (including Telegram Bot), set{' '}
            <code className="rounded bg-indigo-500/12 px-1 py-0.5 text-[var(--text-primary)]">
              GEMINI_API_KEY
            </code>{' '}
            in Vercel Environment Variables.
          </p>
        </div>
      </form>

      {/* Learning Preferences */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <SlidersHorizontal className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Learning Preferences
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Customize your default helper language, English level, and appearance.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Helper Language
            </label>
            <select
              value={motherTongue}
              onChange={(e) => onChangeMotherTongue(e.target.value as MotherTongue)}
              className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="gujarati">ગુજરાતી + English</option>
              <option value="hindi">हिन्दी + English</option>
              <option value="english">English Only</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              English Level
            </label>
            <select
              value={level}
              onChange={(e) => onChangeLevel(e.target.value as ProficiencyLevel)}
              className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
            >
              <option value="Beginner">Beginner (Zero → Basic)</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Workplace Pro">Workplace Pro (Advance)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Display Theme
            </label>
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-full h-10 flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-xs font-semibold text-[var(--text-primary)] hover:border-indigo-400/40 transition"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" /> Switch to Dark Mode
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" /> Switch to Light Mode
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Telegram Bot Integration */}
      <section className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-sm">
              <Send className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                Telegram Bot (100% Free)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Chat &amp; send voice notes to @sophia_gujarat_bot anytime on Telegram.
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              telegramStatus?.configured
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            {telegramStatus?.configured ? 'Ready' : 'Setup Needed'}
          </span>
        </div>

        <div className="text-xs text-[var(--text-secondary)] break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3.5 py-2.5">
          Webhook URL:{' '}
          <code className="font-mono text-[11px] text-[var(--text-primary)]">
            {typeof window !== 'undefined'
              ? `${window.location.origin}/api/telegram/webhook`
              : '/api/telegram/webhook'}
          </code>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {telegramStatus?.configured && (
            <button
              type="button"
              disabled={telegramSetupBusy}
              onClick={async () => {
                setTelegramSetupBusy(true);
                setTelegramSetupMsg(null);
                try {
                  const res = await fetch('/api/telegram/setup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      webhookUrl: `${window.location.origin}/api/telegram/webhook`,
                    }),
                  });
                  const data = (await res.json()) as {
                    ok?: boolean;
                    error?: string;
                    bot?: { username?: string };
                  };
                  if (!res.ok) {
                    setTelegramSetupMsg(data.error || 'Webhook registration failed');
                  } else {
                    const uname = data.bot?.username ? `@${data.bot.username}` : 'your bot';
                    setTelegramSetupMsg(`Connected to ${uname}! Message it on Telegram.`);
                  }
                } catch {
                  setTelegramSetupMsg('Could not reach /api/telegram/setup');
                } finally {
                  setTelegramSetupBusy(false);
                }
              }}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition"
            >
              {telegramSetupBusy ? 'Connecting...' : 'Refresh / Connect Webhook'}
            </button>
          )}
          <a
            href={TELEGRAM_BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-sky-400/35 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition"
          >
            Open @sophia_gujarat_bot
          </a>
        </div>
        {telegramSetupMsg && (
          <div className="text-xs font-semibold text-sky-700 dark:text-sky-300">
            {telegramSetupMsg}
          </div>
        )}
      </section>

      {/* Local Progress Reset */}
      <section className="glass-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-[var(--text-primary)]">
            Local Practice Summary
          </div>
          <div className="text-xs text-[var(--text-muted)]">
            {progress.streakDays}d streak • {progress.xp} XP • Avg fluency {avgFluency}/100 •{' '}
            {progress.completedLessonIds.length} lessons done
          </div>
        </div>
        <button
          type="button"
          onClick={onResetProgress}
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Progress
        </button>
      </section>
    </div>
  );
}
