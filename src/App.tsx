import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Send, X } from 'lucide-react';
import { MobileDock } from './components/layout/MobileDock';
import { PortalHeader } from './components/layout/PortalHeader';
import { PortalSidebar } from './components/layout/PortalSidebar';
import { TELEGRAM_BOT_URL, type PortalTab } from './components/layout/types';
import { DashboardOverview } from './components/portal/DashboardOverview';
import type {
  CommonFixDrill,
  DailyPhrase,
  LessonData,
  MotherTongue,
  ProficiencyLevel,
  PronunciationDrill,
  RoleplayScenario,
  SavedMistake,
  StimulerPrompt,
  UserProgress,
} from './types';

const EyeConnectTutor = lazy(() =>
  import('./components/EyeConnectTutor').then((m) => ({ default: m.EyeConnectTutor })),
);
const FluencyStudio = lazy(() =>
  import('./components/FluencyStudio').then((m) => ({ default: m.FluencyStudio })),
);
const RoleplayArena = lazy(() =>
  import('./components/RoleplayArena').then((m) => ({ default: m.RoleplayArena })),
);
const MistakeVault = lazy(() =>
  import('./components/MistakeVault').then((m) => ({ default: m.MistakeVault })),
);
const StimulerSpeechLab = lazy(() =>
  import('./components/StimulerSpeechLab').then((m) => ({ default: m.StimulerSpeechLab })),
);
const PronunciationStudio = lazy(() =>
  import('./components/PronunciationStudio').then((m) => ({ default: m.PronunciationStudio })),
);

const STORAGE_KEY_PROGRESS = 'eye_connect_progress_v1';
const STORAGE_KEY_API = 'eye_connect_local_api_key';
const STORAGE_KEY_THEME = 'eye_connect_theme';

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function yesterdayIsoDate(): string {
  return new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
}

const DEFAULT_PROGRESS: UserProgress = {
  xp: 120,
  streakDays: 1,
  lastActiveDate: todayIsoDate(),
  minutesToday: 0,
  completedLessonIds: [],
  recentScores: [72, 78, 82],
  mistakes: [],
};

export function App() {
  const [tab, setTab] = useState<PortalTab>('home');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEY_THEME);
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const initial = saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light';
    document.documentElement.classList.toggle('dark', initial === 'dark');
    document.documentElement.classList.toggle('light', initial === 'light');
    return initial;
  });

  const [motherTongue, setMotherTongue] = useState<MotherTongue>('gujarati');
  const [level, setLevel] = useState<ProficiencyLevel>('Beginner');
  const [lessons, setLessons] = useState<LessonData[]>([]);
  const [roleplays, setRoleplays] = useState<RoleplayScenario[]>([]);
  const [stimulerPrompts, setStimulerPrompts] = useState<StimulerPrompt[]>([]);
  const [pronunciationDrills, setPronunciationDrills] = useState<PronunciationDrill[]>([]);
  const [commonFixDrills, setCommonFixDrills] = useState<CommonFixDrill[]>([]);
  const [dailyPhrases, setDailyPhrases] = useState<DailyPhrase[]>([]);
  const [phraseIdx, setPhraseIdx] = useState<number>(0);
  const [voiceName, setVoiceName] = useState<string>('en-IN-NeerjaExpressiveNeural');
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [localApiKey, setLocalApiKey] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY_API) || '',
  );
  const [showKeyModal, setShowKeyModal] = useState<boolean>(false);
  const [draftKey, setDraftKey] = useState('');
  const [telegramStatus, setTelegramStatus] = useState<{
    configured: boolean;
    hasBotToken: boolean;
    hasWebhookSecret: boolean;
    hasGeminiKey: boolean;
  } | null>(null);
  const [telegramSetupMsg, setTelegramSetupMsg] = useState<string | null>(null);
  const [telegramSetupBusy, setTelegramSetupBusy] = useState(false);
  const [activeScenario, setActiveScenario] = useState<{
    title: string;
    context: string;
    openingLine: string;
    keyPhrases?: string[];
    goal?: string;
  } | null>(null);

  const [progress, setProgress] = useState<UserProgress>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROGRESS);
      if (!saved) return DEFAULT_PROGRESS;
      const parsed = { ...DEFAULT_PROGRESS, ...JSON.parse(saved) } as UserProgress;
      const today = todayIsoDate();
      if (parsed.lastActiveDate !== today) {
        return {
          ...parsed,
          minutesToday: 0,
        };
      }
      return parsed;
    } catch {
      return DEFAULT_PROGRESS;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    if (!showKeyModal) return;
    setTelegramSetupMsg(null);
    fetch('/api/telegram/status')
      .then((r) => r.json())
      .then((d) => setTelegramStatus(d))
      .catch(() => setTelegramStatus(null));
  }, [showKeyModal]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => setHasServerKey(Boolean(d.hasServerKey)))
      .catch(() => setHasServerKey(false));

    fetch('/api/curriculum')
      .then((r) => r.json())
      .then((d) => {
        setLessons(d.lessons || []);
        setRoleplays(d.roleplays || []);
        setStimulerPrompts(d.stimulerPrompts || []);
        setPronunciationDrills(d.pronunciationDrills || []);
        setCommonFixDrills(d.commonFixDrills || []);
        setDailyPhrases(d.dailyPhrases || []);
      })
      .catch(() => {});
  }, []);

  const apiKeyHeader = localApiKey.trim() || undefined;
  const keyReady = Boolean(hasServerKey || apiKeyHeader);

  const avgFluency = useMemo(() => {
    if (!progress.recentScores.length) return 0;
    const sum = progress.recentScores.reduce((a, b) => a + b, 0);
    return Math.round(sum / progress.recentScores.length);
  }, [progress.recentScores]);

  function recordScore(score: number, minutesAdded = 2) {
    const today = todayIsoDate();
    setProgress((prev) => {
      let nextStreak = prev.streakDays;
      if (prev.lastActiveDate !== today) {
        nextStreak = prev.lastActiveDate === yesterdayIsoDate() ? prev.streakDays + 1 : 1;
      }
      return {
        ...prev,
        xp: prev.xp + Math.max(10, Math.round(score / 3)),
        streakDays: nextStreak,
        lastActiveDate: today,
        minutesToday: Math.min(180, prev.minutesToday + minutesAdded),
        recentScores: [...prev.recentScores.slice(-9), score],
      };
    });
  }

  function completeLesson(lessonId: string, score: number) {
    const today = todayIsoDate();
    setProgress((prev) => {
      const alreadyDone = prev.completedLessonIds.includes(lessonId);
      let nextStreak = prev.streakDays;
      if (prev.lastActiveDate !== today) {
        nextStreak = prev.lastActiveDate === yesterdayIsoDate() ? prev.streakDays + 1 : 1;
      }
      return {
        ...prev,
        xp: prev.xp + (alreadyDone ? 25 : 100),
        streakDays: nextStreak,
        lastActiveDate: today,
        minutesToday: Math.min(180, prev.minutesToday + 5),
        completedLessonIds: alreadyDone
          ? prev.completedLessonIds
          : [...prev.completedLessonIds, lessonId],
        recentScores: [...prev.recentScores.slice(-9), score],
      };
    });
  }

  function saveMistake(item: Omit<SavedMistake, 'id' | 'savedAt'>) {
    setProgress((prev) => ({
      ...prev,
      mistakes: [
        {
          ...item,
          id: `m-${Date.now()}`,
          savedAt: new Date().toISOString(),
        },
        ...prev.mistakes,
      ],
    }));
  }

  function removeMistake(id: string) {
    setProgress((prev) => ({
      ...prev,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }

  function handleStartRoleplay(scenario: RoleplayScenario) {
    setActiveScenario({
      title: scenario.title,
      context: `${scenario.title}. Eye Connect plays: ${scenario.tutorRole}. User plays: ${scenario.userRole}. Goal: ${scenario.goal}`,
      openingLine: scenario.openingLine,
      keyPhrases: scenario.keyPhrases,
      goal: scenario.goal,
    });
    setTab('tutor');
    setMobileMenuOpen(false);
  }

  function saveApiKeyModal(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = draftKey.trim();
    if (cleaned) {
      localStorage.setItem(STORAGE_KEY_API, cleaned);
      setLocalApiKey(cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
      setLocalApiKey('');
    }
    setShowKeyModal(false);
  }

  function selectTab(id: PortalTab) {
    if (id === 'tutor' && tab !== 'tutor') {
      setActiveScenario(null);
    }
    setTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toggleTheme() {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  }

  return (
    <div className="min-h-screen overflow-x-clip aurora-canvas text-[var(--text-primary)] flex transition-colors safe-area-pt">
      <PortalSidebar
        tab={tab}
        sidebarOpen={sidebarOpen}
        mobileMenuOpen={mobileMenuOpen}
        motherTongue={motherTongue}
        level={level}
        minutesToday={progress.minutesToday}
        streakDays={progress.streakDays}
        xp={progress.xp}
        avgFluency={avgFluency}
        mistakeCount={progress.mistakes.length}
        onSelectTab={selectTab}
        onChangeMotherTongue={setMotherTongue}
        onChangeLevel={setLevel}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <PortalHeader
          tab={tab}
          sidebarOpen={sidebarOpen}
          motherTongue={motherTongue}
          level={level}
          streakDays={progress.streakDays}
          xp={progress.xp}
          theme={theme}
          keyReady={keyReady}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
          onChangeMotherTongue={setMotherTongue}
          onChangeLevel={setLevel}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => {
            setDraftKey(localApiKey);
            setShowKeyModal(true);
          }}
        />

        <main className="flex-1 min-w-0 p-3 pb-28 sm:p-5 sm:pb-28 lg:p-6 lg:pb-8 max-w-7xl w-full mx-auto">
          {!keyReady && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
              <div>
                <span className="font-semibold">API key required:</span> Add your speech service
                key in{' '}
                <code className="rounded bg-amber-500/20 px-1.5 py-0.5 text-xs">.env</code> or click{' '}
                <strong>Connect</strong> to enable live speaking and feedback.
              </div>
              <button
                type="button"
                onClick={() => setShowKeyModal(true)}
                className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition"
              >
                Enter Key
              </button>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {tab === 'home' && (
                <DashboardOverview
                  motherTongue={motherTongue}
                  lessons={lessons}
                  dailyPhrases={dailyPhrases}
                  phraseIdx={phraseIdx}
                  progress={progress}
                  avgFluency={avgFluency}
                  theme={theme}
                  apiKeyHeader={apiKeyHeader}
                  onStartTutor={() => {
                    setActiveScenario(null);
                    setTab('tutor');
                  }}
                  onSelectTab={selectTab}
                  onNextPhrase={() =>
                    setPhraseIdx((i) => (dailyPhrases.length ? (i + 1) % dailyPhrases.length : 0))
                  }
                />
              )}

              <Suspense
                fallback={
                  <div className="glass-panel flex items-center gap-2.5 rounded-2xl p-8 text-sm text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                    Loading module...
                  </div>
                }
              >
                {tab === 'tutor' && (
                  <EyeConnectTutor
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    voiceName={voiceName}
                    onVoiceChange={setVoiceName}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    initialScenario={activeScenario}
                    onScoreRecorded={recordScore}
                    onSaveMistake={saveMistake}
                  />
                )}

                {tab === 'lessons' && (
                  <FluencyStudio
                    lessons={lessons}
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    completedIds={progress.completedLessonIds}
                    onCompleteLesson={completeLesson}
                    onAddCustomLesson={(lesson) => setLessons((prev) => [lesson, ...prev])}
                  />
                )}

                {tab === 'pronunciation' && (
                  <PronunciationStudio
                    drills={pronunciationDrills}
                    fixDrills={commonFixDrills}
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    onScoreRecorded={recordScore}
                  />
                )}

                {tab === 'stimuler' && (
                  <StimulerSpeechLab
                    prompts={stimulerPrompts}
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    onScoreRecorded={recordScore}
                    onSaveMistake={saveMistake}
                  />
                )}

                {tab === 'roleplay' && (
                  <RoleplayArena
                    scenarios={roleplays}
                    motherTongue={motherTongue}
                    apiKeyHeader={apiKeyHeader}
                    onStartRoleplay={handleStartRoleplay}
                  />
                )}

                {tab === 'vault' && (
                  <MistakeVault
                    mistakes={progress.mistakes}
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    onRemoveMistake={removeMistake}
                  />
                )}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>

        <MobileDock
          tab={tab}
          onSelectTab={selectTab}
          onOpenMore={() => setMobileMenuOpen(true)}
        />
      </div>

      {/* Speech, Account & Telegram Settings Modal */}
      <AnimatePresence>
        {showKeyModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[4px]"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onSubmit={saveApiKeyModal}
              className="w-full max-w-md glass-panel-strong rounded-3xl p-6 space-y-4 border border-white/25 dark:border-white/12 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  Speech &amp; Account Settings
                </h3>
                <button
                  type="button"
                  onClick={() => setShowKeyModal(false)}
                  className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-glass)] hover:text-[var(--text-primary)] transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Enter your API key to enable live voice calls, pronunciation playback, and speech
                feedback. For production deployments, configure the server{' '}
                <code className="rounded bg-indigo-500/12 px-1 py-0.5 text-[var(--text-primary)]">
                  .env
                </code>{' '}
                file.
              </p>
              <input
                type="password"
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="Paste API key..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-indigo-500 focus:outline-none"
              />

              {/* Telegram Bot Status Card */}
              <div className="rounded-2xl border border-sky-400/25 bg-sky-500/8 p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between font-semibold text-[var(--text-primary)]">
                  <span className="flex items-center gap-1.5">
                    <Send className="h-3.5 w-3.5 text-sky-500" />
                    Telegram Bot (100% Free)
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      telegramStatus?.configured
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {telegramStatus?.configured ? 'Ready' : 'Setup Needed'}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] break-all">
                  Webhook URL:{' '}
                  <code className="rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 text-[var(--text-primary)]">
                    {typeof window !== 'undefined'
                      ? `${window.location.origin}/api/telegram/webhook`
                      : '/api/telegram/webhook'}
                  </code>
                </div>
                {telegramStatus && !telegramStatus.configured && (
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Missing env vars:{' '}
                    {[
                      !telegramStatus.hasGeminiKey && 'GEMINI_API_KEY',
                      !telegramStatus.hasBotToken && 'TELEGRAM_BOT_TOKEN',
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                      className="rounded-xl bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-700 disabled:opacity-60 transition"
                    >
                      {telegramSetupBusy ? 'Connecting...' : 'Connect Telegram Webhook'}
                    </button>
                  )}
                  <a
                    href={TELEGRAM_BOT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-sky-400/35 px-3 py-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/12 transition"
                  >
                    Open Bot
                  </a>
                </div>
                {telegramSetupMsg && (
                  <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                    {telegramSetupMsg}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => {
                    setProgress(DEFAULT_PROGRESS);
                    setShowKeyModal(false);
                  }}
                  className="text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  Reset Local Progress
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="genz-gradient-btn rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    Save Key
                  </button>
                </div>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
