import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { MobileDock } from './components/layout/MobileDock';
import { PortalHeader } from './components/layout/PortalHeader';
import { PortalSidebar } from './components/layout/PortalSidebar';
import type { PortalTab } from './components/layout/types';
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
const TopicStudio = lazy(() =>
  import('./components/TopicStudio').then((m) => ({ default: m.TopicStudio })),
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
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage })),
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

  function handleStartTopicChat(topic: {
    title: string;
    context: string;
    openingLine: string;
    keyPhrases?: string[];
    goal?: string;
  }) {
    setActiveScenario(topic);
    setTab('tutor');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function handleStartRoleplay(scenario: RoleplayScenario) {
    handleStartTopicChat({
      title: scenario.title,
      context: `${scenario.title}. Eye Connect plays: ${scenario.tutorRole}. User plays: ${scenario.userRole}. Goal: ${scenario.goal}`,
      openingLine: scenario.openingLine,
      keyPhrases: scenario.keyPhrases,
      goal: scenario.goal,
    });
  }

  function saveApiKey(cleaned: string) {
    if (cleaned) {
      localStorage.setItem(STORAGE_KEY_API, cleaned);
      setLocalApiKey(cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEY_API);
      setLocalApiKey('');
    }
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
        keyReady={keyReady}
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
          streakDays={progress.streakDays}
          xp={progress.xp}
          theme={theme}
          keyReady={keyReady}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
          onToggleTheme={toggleTheme}
          onOpenTopics={() => selectTab('topics')}
          onOpenSettings={() => selectTab('settings')}
        />

        <main className="flex-1 min-w-0 p-3 pb-28 sm:p-5 sm:pb-28 lg:p-6 lg:pb-8 max-w-7xl w-full mx-auto">
          {!keyReady && tab !== 'settings' && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/12 px-4 py-3 text-sm text-amber-900 dark:text-amber-100">
              <div>
                <span className="font-semibold">Gemini API key missing:</span> Open{' '}
                <strong>API &amp; Settings</strong> to paste your key for live voice &amp; chat.
              </div>
              <button
                type="button"
                onClick={() => selectTab('settings')}
                className="rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition"
              >
                Open Settings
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
                    window.scrollTo({ top: 0, behavior: 'auto' });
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

                {tab === 'topics' && (
                  <TopicStudio
                    motherTongue={motherTongue}
                    level={level}
                    apiKeyHeader={apiKeyHeader}
                    onStartTopicChat={handleStartTopicChat}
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

                {tab === 'settings' && (
                  <SettingsPage
                    hasServerKey={hasServerKey}
                    localApiKey={localApiKey}
                    motherTongue={motherTongue}
                    level={level}
                    theme={theme}
                    progress={progress}
                    avgFluency={avgFluency}
                    onSaveApiKey={saveApiKey}
                    onChangeMotherTongue={setMotherTongue}
                    onChangeLevel={setLevel}
                    onToggleTheme={toggleTheme}
                    onResetProgress={() => setProgress(DEFAULT_PROGRESS)}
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
    </div>
  );
}

export default App;
