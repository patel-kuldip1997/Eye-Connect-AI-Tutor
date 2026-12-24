import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Flame,
  Gauge,
  GraduationCap,
  MessageSquare,
  Send,
  Sparkles,
  TrendingUp,
  Volume2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DailyPhrase, LessonData, MotherTongue, UserProgress } from '../../types';
import { TELEGRAM_BOT_URL, type PortalTab } from '../layout/types';
import { HeroGraphic } from '../ui/HeroGraphic';

interface Props {
  motherTongue: MotherTongue;
  lessons: LessonData[];
  dailyPhrases: DailyPhrase[];
  phraseIdx: number;
  progress: UserProgress;
  avgFluency: number;
  theme: 'light' | 'dark';
  apiKeyHeader?: string;
  onStartTutor: () => void;
  onSelectTab: (tab: PortalTab) => void;
  onNextPhrase: () => void;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.36, ease: [0.16, 1, 0.3, 1] as const },
  },
};

export function DashboardOverview({
  motherTongue,
  lessons,
  dailyPhrases,
  phraseIdx,
  progress,
  avgFluency,
  theme,
  apiKeyHeader,
  onStartTutor,
  onSelectTab,
  onNextPhrase,
}: Props) {
  const chartData = progress.recentScores.map((score, idx) => ({
    label: `S${idx + 1}`,
    score,
  }));

  const completedCount = progress.completedLessonIds.length;
  const totalLessons = lessons.length || 10;
  const nextLesson =
    lessons.find((l) => !progress.completedLessonIds.includes(l.id)) || lessons[0];
  const activePhrase = dailyPhrases[phraseIdx];
  const isDark = theme === 'dark';

  const stats = [
    {
      label: 'Streak',
      value: `${progress.streakDays}d`,
      hint: 'Daily streak',
      icon: Flame,
      tone: 'from-amber-500/20 to-orange-500/20 text-amber-600 dark:text-amber-300 border-amber-400/30',
    },
    {
      label: 'Total XP',
      value: `${progress.xp}`,
      hint: 'Practice XP',
      icon: Award,
      tone: 'from-indigo-500/20 to-violet-500/20 text-indigo-600 dark:text-indigo-300 border-indigo-400/30',
    },
    {
      label: 'Fluency',
      value: `${avgFluency}`,
      hint: 'Avg / 100',
      icon: TrendingUp,
      tone: 'from-emerald-500/20 to-teal-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-400/30',
    },
    {
      label: 'Course',
      value: `${completedCount}/${totalLessons}`,
      hint: 'Zero → Pro',
      icon: BookOpen,
      tone: 'from-cyan-500/20 to-sky-500/20 text-cyan-600 dark:text-cyan-300 border-cyan-400/30',
    },
  ];

  const modules = [
    {
      id: 'tutor' as PortalTab,
      badge: 'Live Voice',
      title: 'Sophia AI Tutor',
      desc: 'Speak naturally in English or Gujarati and get instant grammar fixes + voice replies.',
      icon: MessageSquare,
      iconBg: 'from-indigo-500 to-violet-600',
      onClick: onStartTutor,
    },
    {
      id: 'lessons' as PortalTab,
      badge: 'Zero → Pro',
      title: '10-Day Guided Course',
      desc: 'Small simple daily lessons, word jumbles, translations & custom topic builder.',
      icon: GraduationCap,
      iconBg: 'from-emerald-500 to-teal-600',
      onClick: () => onSelectTab('lessons'),
    },
    {
      id: 'stimuler' as PortalTab,
      badge: 'IELTS Band',
      title: 'Speech Lab & Analysis',
      desc: '60-second impromptu speech scoring, WPM pace, filler word check & model answers.',
      icon: Gauge,
      iconBg: 'from-amber-500 to-rose-500',
      onClick: () => onSelectTab('stimuler'),
    },
    {
      id: 'roleplay' as PortalTab,
      badge: 'Real World',
      title: 'Roleplay Arena',
      desc: 'Job interviews, client calls, cafe ordering, airport check-in & daily small talk.',
      icon: Briefcase,
      iconBg: 'from-sky-500 to-indigo-600',
      onClick: () => onSelectTab('roleplay'),
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-5"
    >
      {/* Hero Command Center Bento */}
      <motion.section
        variants={itemVariants}
        className="hero-portal-surface relative overflow-hidden rounded-[28px] p-6 sm:p-8"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/20 via-violet-500/15 to-cyan-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 dot-grid-overlay opacity-50"
        />

        <div className="relative grid gap-6 md:grid-cols-12 items-center">
          <div className="md:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/25 bg-[var(--surface-glass-strong)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] shadow-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Sophia AI Portal</span>
              <span className="text-[var(--text-muted)]">•</span>
              <span>
                {motherTongue === 'gujarati'
                  ? 'ગુજરાતી + English'
                  : motherTongue === 'hindi'
                    ? 'हिन्दी + English'
                    : 'Immersion Mode'}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.1] text-[var(--text-primary)]">
              Speak English{' '}
              <span className="text-gradient-brand">With Zero Fear</span>
            </h1>

            <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-xl">
              Learn from absolute zero to confident speaking with small daily topics, instant
              Gujarati explanations, real-time voice coaching, and 24×7 Telegram practice.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartTutor}
                className="genz-gradient-btn flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
              >
                <MessageSquare className="h-4 w-4" />
                Talk to Sophia
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('lessons')}
                className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-indigo-400/40 transition"
              >
                <GraduationCap className="h-4 w-4 text-indigo-500 dark:text-cyan-400" />
                {nextLesson ? `Day ${nextLesson.day} Lesson` : '10-Day Course'}
              </button>

              <a
                href={TELEGRAM_BOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-2xl border border-sky-400/35 bg-sky-500/12 px-4 py-3 text-sm font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition"
              >
                <Send className="h-3.5 w-3.5" />
                Telegram Bot
              </a>
            </div>
          </div>

          <div className="md:col-span-5">
            <HeroGraphic onTalkClick={onStartTutor} />
          </div>
        </div>
      </motion.section>

      {/* KPI Stat Strip */}
      <motion.section variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="min-w-0 glass-bento rounded-2xl p-3.5 sm:p-5 flex items-start justify-between gap-2 sm:gap-3"
            >
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] whitespace-nowrap">
                  {s.label}
                </div>
                <div className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tabular-nums text-[var(--text-primary)] leading-none">
                  {s.value}
                </div>
                <div className="mt-1.5 text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                  {s.hint}
                </div>
              </div>
              <div
                className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br border ${s.tone}`}
              >
                <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </div>
            </div>
          );
        })}
      </motion.section>

      {/* 10-Day Zero-to-Advance Visual Roadmap Strip */}
      {lessons.length > 0 && (
        <motion.section variants={itemVariants} className="min-w-0 w-full overflow-hidden glass-panel rounded-3xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-500 dark:text-cyan-400" />
                Zero-to-Advance Speaking Roadmap
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Start from tiny basic sentences and progress step-by-step to confident meetings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('lessons')}
              className="flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3 py-1.5 text-xs font-semibold text-indigo-600 dark:text-cyan-300 hover:border-indigo-400/50 transition"
            >
              Open Course <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {lessons.map((lesson) => {
              const done = progress.completedLessonIds.includes(lesson.id);
              const isNext = nextLesson?.id === lesson.id;
              const badge =
                lesson.level === 'Beginner'
                  ? 'Basic'
                  : lesson.level === 'Intermediate'
                    ? 'Inter'
                    : 'Advance';
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onSelectTab('lessons')}
                  className={`shrink-0 w-[164px] rounded-2xl border p-3 text-left transition ${
                    done
                      ? 'border-emerald-400/40 bg-emerald-500/10'
                      : isNext
                        ? 'border-indigo-500/50 bg-indigo-500/12 ring-1 ring-indigo-500/20'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] hover:border-indigo-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-[var(--text-primary)]">
                      Day {lesson.day}
                    </span>
                    <span className="flex items-center gap-1">
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                          lesson.level === 'Beginner'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : lesson.level === 'Intermediate'
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                        }`}
                      >
                        {badge}
                      </span>
                      {done && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[var(--text-secondary)] line-clamp-2 leading-snug">
                    {lesson.title}
                  </div>
                </button>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Interactive Analytics + Daily Routine */}
      <motion.section variants={itemVariants} className="grid gap-4 lg:grid-cols-12">
        {/* Recharts Fluency Trend Chart */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-emerald-500" />
                Fluency Growth Trend
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Your recent speaking session scores out of 100
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-emerald-500/15 border border-emerald-400/30 px-3 py-1 text-xs font-bold tabular-nums text-[var(--ok-text)]">
              Avg {avgFluency}/100
            </span>
          </div>

          <div className="h-48 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="fluencyAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.42} />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)'}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: isDark
                      ? '1px solid rgba(255,255,255,0.14)'
                      : '1px solid rgba(99,102,241,0.2)',
                    background: isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.95)',
                    color: isDark ? '#f8fafc' : '#0f172a',
                    fontSize: 12,
                    fontWeight: 600,
                    boxShadow: '0 12px 30px -10px rgba(0,0,0,0.25)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Fluency"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  fill="url(#fluencyAreaGrad)"
                  dot={{ r: 3.5, fill: '#06b6d4', strokeWidth: 0 }}
                  activeDot={{ r: 5.5, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily 20-Minute Sprint Checklist */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 flex flex-col justify-between space-y-3.5">
          <div>
            <h2 className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)]">
              Today’s 20-Minute Routine
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {progress.minutesToday} of 20 minutes completed today
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-indigo-500/12 dark:bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, (progress.minutesToday / 20) * 100)}%`,
                  background: 'var(--pill-gradient)',
                }}
              />
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              {
                title: '1. Live Warmup with Sophia',
                meta: '5 min',
                sub: 'Short voice Q&A',
                color: 'text-indigo-600 dark:text-cyan-300',
                onClick: onStartTutor,
              },
              {
                title: '2. Complete Daily Topic Lesson',
                meta: '10 min',
                sub: nextLesson ? `Day ${nextLesson.day}` : 'Course',
                color: 'text-emerald-600 dark:text-emerald-300',
                onClick: () => onSelectTab('lessons'),
              },
              {
                title: '3. Pronunciation & 60s Check',
                meta: '5 min',
                sub: 'Speech Lab',
                color: 'text-amber-600 dark:text-amber-300',
                onClick: () => onSelectTab('stimuler'),
              },
            ].map((step) => (
              <button
                key={step.title}
                type="button"
                onClick={step.onClick}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3.5 py-3 text-left transition hover:border-indigo-400/45 hover:translate-x-0.5"
              >
                <div className="min-w-0">
                  <div className="font-bold text-[var(--text-primary)] truncate">{step.title}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{step.sub}</div>
                </div>
                <span className={`shrink-0 font-bold tabular-nums ${step.color} flex items-center gap-1`}>
                  {step.meta} <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 4 Practice Module Bento Cards */}
      <motion.section variants={itemVariants} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {modules.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={m.onClick}
              className="group glass-bento rounded-3xl p-5 text-left flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${m.iconBg} text-white shadow-md`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--text-muted)]">
                  {m.badge}
                </span>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)] flex items-center justify-between gap-1">
                  <span>{m.title}</span>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-indigo-500" />
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {m.desc}
                </p>
              </div>
            </button>
          );
        })}
      </motion.section>

      {/* Phrase Drop of the Day */}
      {activePhrase && (
        <motion.section
          variants={itemVariants}
          className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Phrase Drop of the Day
            </div>
            <div className="font-display text-lg font-bold text-[var(--text-primary)]">
              “{activePhrase.phrase}”
            </div>
            <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed">
              {activePhrase.meaning[motherTongue]} —{' '}
              <span className="italic text-[var(--text-muted)]">{activePhrase.example}</span>
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const { playSpeechAudio } = await import('../../lib/audio');
                await playSpeechAudio({
                  text: `${activePhrase.phrase}. ${activePhrase.example}`,
                  apiKeyHeader,
                });
              }}
              className="genz-gradient-btn flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Listen
            </button>
            {dailyPhrases.length > 1 && (
              <button
                type="button"
                onClick={onNextPhrase}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-indigo-400/40 transition"
              >
                Next Phrase
              </button>
            )}
          </div>
        </motion.section>
      )}
    </motion.div>
  );
}
