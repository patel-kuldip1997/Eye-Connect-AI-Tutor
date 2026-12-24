import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  ExternalLink,
  Flame,
  PanelLeftClose,
  PanelLeftOpen,
  Send,
  Target,
  X,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel } from '../../types';
import { BrandMark } from '../ui/BrandMark';
import { PORTAL_NAV_ITEMS, TELEGRAM_BOT_URL, type PortalTab } from './types';

interface Props {
  tab: PortalTab;
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  minutesToday: number;
  streakDays: number;
  xp: number;
  avgFluency: number;
  mistakeCount: number;
  keyReady: boolean;
  onSelectTab: (tab: PortalTab) => void;
  onChangeMotherTongue: (m: MotherTongue) => void;
  onChangeLevel: (l: ProficiencyLevel) => void;
  onToggleSidebar: () => void;
  onCloseMobile: () => void;
}

const GROUPS: Array<'Learn' | 'Practice' | 'Library & Setup'> = [
  'Learn',
  'Practice',
  'Library & Setup',
];

export function PortalSidebar({
  tab,
  sidebarOpen,
  mobileMenuOpen,
  motherTongue,
  level,
  minutesToday,
  streakDays,
  xp,
  avgFluency,
  mistakeCount,
  keyReady,
  onSelectTab,
  onChangeMotherTongue,
  onChangeLevel,
  onToggleSidebar,
  onCloseMobile,
}: Props) {
  const pct = Math.min(100, Math.round((minutesToday / 20) * 100));
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (pct / 100) * ringCircumference;

  return (
    <>
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[3px] lg:hidden"
            onClick={onCloseMobile}
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col h-[100dvh] bg-[var(--surface-elevated)]/96 lg:bg-[var(--surface-glass)] backdrop-blur-2xl border-r border-[var(--border-subtle)] transition-[width,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:sticky lg:top-0 lg:h-screen ${
          mobileMenuOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        } ${sidebarOpen ? 'lg:w-64' : 'lg:w-[78px]'}`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-3.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`flex items-center gap-2.5 overflow-hidden text-left ${
              !sidebarOpen ? 'lg:mx-auto' : ''
            }`}
          >
            <BrandMark className="h-9 w-9" />
            <div className={`truncate ${!sidebarOpen ? 'lg:hidden' : ''}`}>
              <div className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
                Eye Connect
              </div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                AI English Portal
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden lg:flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-glass-strong)] hover:text-[var(--text-primary)] transition"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface-glass-strong)]"
            title="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {GROUPS.map((group) => {
            const items = PORTAL_NAV_ITEMS.filter((n) => n.group === group);
            return (
              <div key={group} className="space-y-1">
                <div
                  className={`px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)] ${
                    !sidebarOpen ? 'lg:hidden' : ''
                  }`}
                >
                  {group}
                </div>
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      title={!sidebarOpen ? item.label : undefined}
                      className={`relative flex w-full items-center gap-3 rounded-2xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'text-white font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-glass-strong)] hover:text-[var(--text-primary)]'
                      } ${!sidebarOpen ? 'lg:justify-center lg:px-0' : ''}`}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-0 rounded-2xl genz-gradient-btn"
                        />
                      )}
                      <span
                        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-indigo-500/8 dark:bg-white/5 ' + item.iconTone
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px]" />
                      </span>
                      <span
                        className={`relative z-10 flex-1 text-left truncate ${
                          !sidebarOpen ? 'lg:hidden' : ''
                        }`}
                      >
                        {item.label}
                      </span>
                      {item.badge && sidebarOpen && (
                        <span
                          className={`relative z-10 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                            active
                              ? 'bg-white/25 text-white'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      {item.id === 'vault' && mistakeCount > 0 && sidebarOpen && (
                        <span
                          className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            active
                              ? 'bg-white/25 text-white'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                          }`}
                        >
                          {mistakeCount}
                        </span>
                      )}
                      {item.id === 'settings' && sidebarOpen && (
                        <span
                          className={`relative z-10 h-2 w-2 rounded-full ${
                            keyReady ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'
                          }`}
                          title={keyReady ? 'Gemini API Ready' : 'API Key Needed'}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Progress & Telegram Cards */}
        <div className={`p-3 space-y-2.5 shrink-0 ${!sidebarOpen ? 'lg:hidden' : ''}`}>
          {/* Mobile Language & Level Pickers */}
          <div className="sm:hidden grid grid-cols-2 gap-2">
            <select
              value={motherTongue}
              onChange={(e) => onChangeMotherTongue(e.target.value as MotherTongue)}
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-2 text-xs font-semibold text-[var(--text-primary)]"
              aria-label="Explanation Language"
            >
              <option value="gujarati">ગુજરાતી + EN</option>
              <option value="hindi">हिन्दी + EN</option>
              <option value="english">English Only</option>
            </select>
            <select
              value={level}
              onChange={(e) => onChangeLevel(e.target.value as ProficiencyLevel)}
              className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-2 text-xs font-semibold text-[var(--text-primary)]"
              aria-label="Proficiency Level"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Workplace Pro">Pro</option>
            </select>
          </div>

          {/* Telegram Quick Card */}
          <a
            href={TELEGRAM_BOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-2.5 rounded-2xl border border-sky-400/30 bg-gradient-to-r from-sky-500/12 to-indigo-500/12 px-3 py-2.5 transition hover:border-sky-400/60"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white shadow-sm">
              <Send className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                Sophia on Telegram
              </div>
              <div className="text-[10px] text-[var(--text-muted)] truncate">
                @sophia_gujarat_bot • Free
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>

          {/* Daily Goal Ring Card */}
          <div className="glass-panel-strong rounded-2xl p-3.5 space-y-2.5">
            <div className="flex md:hidden items-center justify-between text-xs font-semibold tabular-nums border-b border-[var(--border-subtle)] pb-2">
              <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Flame className="h-3.5 w-3.5" /> {streakDays}d streak
              </span>
              <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-300">
                <Award className="h-3.5 w-3.5" /> {xp} XP
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
                <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44">
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    className="text-indigo-500/15 dark:text-slate-700"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#sidebarGoalGrad)"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                  <defs>
                    <linearGradient id="sidebarGoalGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                </svg>
                <span className="absolute text-[10px] font-bold tabular-nums text-[var(--text-primary)]">
                  {pct}%
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  <Target className="h-3 w-3 text-indigo-500" />
                  Daily Goal
                </div>
                <div className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                  {minutesToday} / 20 min
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
                  Avg fluency {avgFluency}/100
                </div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
