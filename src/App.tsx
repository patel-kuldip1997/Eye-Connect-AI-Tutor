import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AudioLines,
  Award,
  BookMarked,
  Briefcase,
  CheckCircle2,
  Flame,
  Gauge,
  GraduationCap,
  Home,
  KeyRound,
  Loader2,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Target,
  TrendingUp,
  Volume2,
  X,
} from 'lucide-react';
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

type Tab = 'home' | 'tutor' | 'lessons' | 'pronunciation' | 'stimuler' | 'roleplay' | 'vault';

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
  recentScores: [78, 82],
  mistakes: [],
};

export function App() {
  const [tab, setTab] = useState<Tab>('home');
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

  const avgFluency = useMemo(() => {
    if (progress.recentScores.length === 0) return 80;
    const sum = progress.recentScores.reduce((a, b) => a + b, 0);
    return Math.round(sum / progress.recentScores.length);
  }, [progress.recentScores]);

  const keyReady = Boolean(hasServerKey || localApiKey.trim().length > 0);
  const apiKeyHeader = localApiKey.trim() || undefined;

  function applyActivity(
    prev: UserProgress,
    minutesAdd: number,
  ): Pick<UserProgress, 'streakDays' | 'lastActiveDate' | 'minutesToday'> {
    const today = todayIsoDate();
    if (prev.lastActiveDate === today) {
      return {
        streakDays: prev.streakDays,
        lastActiveDate: today,
        minutesToday: Math.min(60, prev.minutesToday + minutesAdd),
      };
    }
    const nextStreak = prev.lastActiveDate === yesterdayIsoDate() ? prev.streakDays + 1 : 1;
    return {
      streakDays: nextStreak,
      lastActiveDate: today,
      minutesToday: Math.min(60, minutesAdd),
    };
  }

  function recordScore(score: number, xpEarned: number) {
    setProgress((prev) => ({
      ...prev,
      ...applyActivity(prev, 2),
      xp: prev.xp + xpEarned,
      recentScores: [...prev.recentScores.slice(-9), score],
    }));
  }

  function completeLesson(lessonId: string, score: number) {
    setProgress((prev) => ({
      ...prev,
      ...applyActivity(prev, 10),
      xp: prev.xp + 50,
      completedLessonIds: prev.completedLessonIds.includes(lessonId)
        ? prev.completedLessonIds
        : [...prev.completedLessonIds, lessonId],
      recentScores: [...prev.recentScores.slice(-9), score],
    }));
  }

  function saveMistake(mistake: Omit<SavedMistake, 'id' | 'savedAt'>) {
    setProgress((prev) => ({
      ...prev,
      mistakes: [
        {
          ...mistake,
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

  const navItems: Array<{ id: Tab; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Overview', icon: Home },
    { id: 'tutor', label: 'Sophia — Speaking Tutor', icon: MessageSquare },
    { id: 'lessons', label: 'Daily Lessons', icon: GraduationCap },
    { id: 'pronunciation', label: 'Pronunciation Lab', icon: AudioLines },
    { id: 'stimuler', label: 'Speech Lab & IELTS', icon: Gauge },
    { id: 'roleplay', label: 'Roleplay Practice', icon: Briefcase },
    { id: 'vault', label: 'Mistake Notebook', icon: BookMarked },
  ];

  function selectTab(id: Tab) {
    if (id === 'tutor' && tab !== 'tutor') {
      setActiveScenario(null);
    }
    setTab(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen overflow-x-hidden aurora-canvas text-[var(--text-primary)] flex transition-colors safe-area-pt">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Collapsible Glass Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col glass-panel border-y-0 border-l-0 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen ${
          mobileMenuOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        } ${sidebarOpen ? 'lg:w-64' : 'lg:w-[76px]'}`}
      >
        {/* Sidebar Header + Opener/Closer */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-3.5">
          <div className={`flex items-center gap-2.5 overflow-hidden ${!sidebarOpen && 'lg:hidden'}`}>
            <div
              style={{ background: 'var(--orb-idle)' }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white shadow-sm"
            >
              EC
            </div>
            <div className="truncate">
              <div className="text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
                Eye Connect
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                Sophia 2027 Studio
              </div>
            </div>
          </div>

          {!sidebarOpen && (
            <div
              style={{ background: 'var(--orb-idle)' }}
              className="hidden lg:flex h-9 w-9 mx-auto items-center justify-center rounded-xl text-xs font-extrabold text-white"
            >
              EC
            </div>
          )}

          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            title="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => selectTab(item.id)}
                  title={!sidebarOpen ? item.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'genz-gradient-btn font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-glass-strong)] hover:text-[var(--text-primary)]'
                  } ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-white' : 'text-[var(--text-muted)]'
                    }`}
                  />
                  <span className={`truncate ${!sidebarOpen ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                </button>
              );
          })}
        </nav>

        {/* Daily Goal Glass Bento */}
        {sidebarOpen && (
          <div className="m-3 glass-panel-strong rounded-2xl p-4 space-y-3">
            <div className="flex md:hidden items-center justify-between text-xs font-semibold tabular-nums border-b border-slate-200 dark:border-slate-800 pb-2.5">
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" /> {progress.streakDays}d streak
              </span>
              <span className="flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                <Award className="h-3.5 w-3.5" /> {progress.xp} XP
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Daily Practice
              </span>
              <Target className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">
                  {progress.minutesToday} / 20
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">min</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{ width: `${Math.min(100, (progress.minutesToday / 20) * 100)}%` }}
                />
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-2.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Avg Fluency</span>
              <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {avgFluency}/100
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Floating Top Utility Glass Bar */}
        <header className="sticky top-0 z-30 flex min-h-14 flex-wrap items-center justify-between gap-2 glass-panel border-x-0 border-t-0 px-3 py-2 sm:px-4 lg:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              title="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Open sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <div className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              {navItems.find((n) => n.id === tab)?.label}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <select
              value={motherTongue}
              onChange={(e) => setMotherTongue(e.target.value as MotherTongue)}
              className="max-w-[120px] sm:max-w-none rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Explanation Language"
            >
              <option value="gujarati">ગુજરાતી + English</option>
              <option value="hindi">हिन्दी + English</option>
              <option value="english">English Only</option>
            </select>

            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as ProficiencyLevel)}
              className="max-w-[105px] sm:max-w-none rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Proficiency Level"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Workplace Pro">Workplace Pro</option>
            </select>

            <div className="hidden md:flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-800">
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" /> {progress.streakDays}d
              </span>
              <span className="text-slate-300 dark:text-slate-600">|</span>
              <span className="flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                <Award className="h-3.5 w-3.5" /> {progress.xp} XP
              </span>
            </div>

            {/* Dark / Light Screen Toggle */}
            <button
              onClick={() => {
                const next = theme === 'light' ? 'dark' : 'light';
                document.documentElement.classList.toggle('dark', next === 'dark');
                localStorage.setItem(STORAGE_KEY_THEME, next);
                setTheme(next);
              }}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              title={theme === 'light' ? 'Switch to Dark Screen' : 'Switch to White Screen'}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <button
              onClick={() => {
                setDraftKey(localApiKey);
                setShowKeyModal(true);
              }}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-xs font-semibold transition ${
                keyReady
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {keyReady ? 'Voice Connected' : 'Connect Key'}
              </span>
              <span className="sm:hidden">{keyReady ? 'Ready' : 'Key'}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-3 pb-24 sm:p-4 sm:pb-24 lg:p-6 lg:pb-6 max-w-6xl w-full mx-auto">
          {!keyReady && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              <div>
                <span className="font-semibold">API key required:</span> Add your speech service key in{' '}
                <code className="rounded bg-amber-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs">.env</code> or click{' '}
                <strong>Connect Key</strong> to enable live speaking and feedback.
              </div>
              <button
                onClick={() => setShowKeyModal(true)}
                className="rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Enter Key
              </button>
            </div>
          )}

          {tab === 'home' && (
            <div className="space-y-5">
              {/* 2027 Gen-Z Spatial Hero Bento Card */}
              <div className="glass-panel relative overflow-hidden rounded-3xl p-6 sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/25 via-cyan-400/20 to-emerald-400/15 blur-2xl"
                />
                <div className="relative max-w-2xl space-y-3.5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    Sophia 2027 Voice Studio •{' '}
                    {motherTongue === 'gujarati'
                      ? 'ગુજરાતી + English'
                      : motherTongue === 'hindi'
                        ? 'हिन्दी + English'
                        : 'Immersion Mode'}
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    Speak English With Zero Hesitation
                  </h1>
                  <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    Talk live with Sophia in English or Gujarati, see instant grammar glow-ups,
                    practice 20-minute fluency sprints, and level up your speaking band score.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => {
                        setActiveScenario(null);
                        setTab('tutor');
                      }}
                      className="genz-gradient-btn flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Talk to Sophia Now
                    </button>
                    <button
                      onClick={() => setTab('lessons')}
                      className="flex items-center gap-2 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:opacity-90 transition"
                    >
                      <GraduationCap className="h-4 w-4 text-indigo-500 dark:text-cyan-400" />
                      Daily 20-Min Lesson
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Gen-Z Bento Practice Modules */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  onClick={() => {
                    setActiveScenario(null);
                    setTab('tutor');
                  }}
                  className="glass-bento rounded-3xl p-5 text-left"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 text-indigo-600 dark:text-cyan-300 border border-indigo-400/30">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-[var(--text-primary)]">
                    Sophia — Speaking Tutor
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    Real-time orb voice Q&A in English or Gujarati with instant fixes.
                  </p>
                </button>

                <button
                  onClick={() => setTab('lessons')}
                  className="glass-bento rounded-3xl p-5 text-left"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-400/30">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-[var(--text-primary)]">
                    Daily Lessons
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    5-step fluency practice: patterns, listening, translation & speaking.
                  </p>
                </button>

                <button
                  onClick={() => setTab('stimuler')}
                  className="glass-bento rounded-3xl p-5 text-left"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-rose-500/20 text-amber-600 dark:text-amber-300 border border-amber-400/30">
                    <Gauge className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-[var(--text-primary)]">
                    Speech Lab & IELTS
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    60-second speech scoring, WPM pace, filler check & IELTS band.
                  </p>
                </button>

                <button
                  onClick={() => setTab('roleplay')}
                  className="glass-bento rounded-3xl p-5 text-left"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 text-purple-600 dark:text-pink-300 border border-purple-400/30">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <h3 className="mt-3.5 text-sm font-bold text-[var(--text-primary)]">
                    Roleplay Arena
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    Practice interviews, office standups, client calls & travel scenes.
                  </p>
                </button>
              </div>

              {/* Daily Checklist & Fluency Trend */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="glass-panel rounded-3xl p-5 space-y-3">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    Today’s 20-Minute Routine
                  </div>
                  <div className="space-y-2 text-xs">
                    <button
                      onClick={() => setTab('tutor')}
                      className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-3 text-left hover:border-indigo-400/50 transition"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        1. Talk live with Sophia
                      </span>
                      <span className="text-indigo-600 dark:text-cyan-300 font-semibold">
                        5 min →
                      </span>
                    </button>
                    <button
                      onClick={() => setTab('lessons')}
                      className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-3 text-left hover:border-emerald-400/50 transition"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        2. Complete 1 Fluency Lesson
                      </span>
                      <span className="text-[var(--ok-text)] font-semibold">
                        {progress.completedLessonIds.length} completed →
                      </span>
                    </button>
                    <button
                      onClick={() => setTab('pronunciation')}
                      className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-3 text-left hover:border-sky-400/50 transition"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        3. Shadowing & Pronunciation Drill
                      </span>
                      <span className="text-sky-600 dark:text-sky-300 font-semibold">
                        5 min →
                      </span>
                    </button>
                    <button
                      onClick={() => setTab('stimuler')}
                      className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-4 py-3 text-left hover:border-amber-400/50 transition"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        4. 60-Second Speech Evaluation
                      </span>
                      <span className="text-amber-600 dark:text-amber-300 font-semibold">
                        1 min →
                      </span>
                    </button>
                  </div>
                </div>

                <div className="glass-panel rounded-3xl p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                      <TrendingUp className="h-4 w-4 text-emerald-500" />
                      Recent Fluency Scores
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--ok-text)]">
                      Avg {avgFluency}/100
                    </span>
                  </div>
                  <div className="flex items-end gap-2 h-24 pt-2">
                    {progress.recentScores.map((sc, idx) => (
                      <div
                        key={idx}
                        className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                      >
                        <div
                          className="w-full rounded-t-xl bg-gradient-to-t from-indigo-600 via-violet-500 to-cyan-400 transition-all"
                          style={{ height: `${Math.max(15, sc)}%` }}
                          title={`Score: ${sc}/100`}
                        />
                        <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                          {sc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {dailyPhrases[phraseIdx] && (
                <div className="glass-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                      Phrase Drop of the Day
                    </div>
                    <div className="text-base font-bold text-[var(--text-primary)]">
                      “{dailyPhrases[phraseIdx].phrase}”
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {dailyPhrases[phraseIdx].meaning[motherTongue]} —{' '}
                      <span className="italic text-[var(--text-muted)]">
                        {dailyPhrases[phraseIdx].example}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const { playSpeechAudio } = await import('./lib/audio');
                        await playSpeechAudio({
                          text: `${dailyPhrases[phraseIdx].phrase}. ${dailyPhrases[phraseIdx].example}`,
                          apiKeyHeader,
                          voice: voiceName,
                        });
                      }}
                      className="genz-gradient-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      Listen
                    </button>
                    {dailyPhrases.length > 1 && (
                      <button
                        onClick={() => setPhraseIdx((i) => (i + 1) % dailyPhrases.length)}
                        className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:opacity-90"
                      >
                        Next Phrase
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <Suspense
            fallback={
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-8 text-sm text-slate-600 dark:text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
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
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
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
        </main>

        {/* Mobile Floating Spatial Dock */}
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-2 inset-x-3 z-30 grid grid-cols-5 rounded-3xl glass-panel-strong py-1.5 px-2 lg:hidden safe-area-pb"
        >
          {[
            { id: 'home' as Tab, label: 'Home', icon: Home },
            { id: 'tutor' as Tab, label: 'Sophia', icon: MessageSquare },
            { id: 'lessons' as Tab, label: 'Lessons', icon: GraduationCap },
            { id: 'pronunciation' as Tab, label: 'Sounds', icon: AudioLines },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'genz-gradient-btn'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-semibold transition ${
              tab === 'stimuler' || tab === 'roleplay' || tab === 'vault'
                ? 'genz-gradient-btn'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Menu className="h-4 w-4" />
            <span>More</span>
          </button>
        </nav>
      </div>

      {/* API Key & Progress Settings Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={saveApiKeyModal}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Speech & Account Settings
              </h3>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Enter your API key to enable live voice calls, pronunciation playback, and speech
              feedback. For production deployments, configure the server{' '}
              <code className="rounded bg-slate-100 dark:bg-slate-800 px-1 py-0.5 text-slate-800 dark:text-slate-200">
                .env
              </code>{' '}
              file.
            </p>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="Paste API key..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between font-semibold text-slate-800 dark:text-slate-200">
                <span>Telegram Bot (Sophia • 100% Free)</span>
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
              <div className="text-[11px] text-slate-600 dark:text-slate-400 break-all">
                Webhook URL:{' '}
                <code className="rounded bg-slate-200/70 px-1 py-0.5 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}/api/telegram/webhook`
                    : '/api/telegram/webhook'}
                </code>
              </div>
              {telegramStatus && !telegramStatus.configured && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Missing env vars:{' '}
                  {[
                    !telegramStatus.hasGeminiKey && 'GEMINI_API_KEY',
                    !telegramStatus.hasBotToken && 'TELEGRAM_BOT_TOKEN',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </div>
              )}
              {telegramStatus?.configured && (
                <div className="flex items-center gap-2 pt-0.5">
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
                    className="rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-700 disabled:opacity-60"
                  >
                    {telegramSetupBusy ? 'Connecting...' : 'Connect Telegram Webhook'}
                  </button>
                </div>
              )}
              {telegramSetupMsg && (
                <div className="text-[11px] font-medium text-sky-700 dark:text-sky-300">
                  {telegramSetupMsg}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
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
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
                >
                  Save Key
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default App;
