import {
  Award,
  ChevronDown,
  Flame,
  KeyRound,
  Menu,
  Moon,
  PanelLeftOpen,
  Sun,
} from 'lucide-react';
import type { MotherTongue, ProficiencyLevel } from '../../types';
import { PORTAL_NAV_ITEMS, type PortalTab } from './types';

interface Props {
  tab: PortalTab;
  sidebarOpen: boolean;
  motherTongue: MotherTongue;
  level: ProficiencyLevel;
  streakDays: number;
  xp: number;
  theme: 'light' | 'dark';
  keyReady: boolean;
  onOpenMobileMenu: () => void;
  onOpenSidebar: () => void;
  onChangeMotherTongue: (m: MotherTongue) => void;
  onChangeLevel: (l: ProficiencyLevel) => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function PortalHeader({
  tab,
  sidebarOpen,
  motherTongue,
  level,
  streakDays,
  xp,
  theme,
  keyReady,
  onOpenMobileMenu,
  onOpenSidebar,
  onChangeMotherTongue,
  onChangeLevel,
  onToggleTheme,
  onOpenSettings,
}: Props) {
  const current = PORTAL_NAV_ITEMS.find((n) => n.id === tab) || PORTAL_NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/92 backdrop-blur-2xl px-3 sm:px-5 lg:px-6 shrink-0 shadow-sm">
      {/* Left: Drawer button + Title + Subtitle */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-[var(--text-primary)]"
          title="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {!sidebarOpen && (
          <button
            type="button"
            onClick={onOpenSidebar}
            className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <div className="min-w-0">
          <div className="font-display text-[15px] sm:text-base font-bold tracking-tight text-[var(--text-primary)] truncate leading-tight">
            {current.label}
          </div>
          <div className="hidden sm:block text-[11px] text-[var(--text-muted)] truncate">
            {current.subtitle}
          </div>
        </div>
      </div>

      {/* Right: Clean Single-Row Utility Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="relative hidden sm:block shrink-0">
          <select
            value={motherTongue}
            onChange={(e) => onChangeMotherTongue(e.target.value as MotherTongue)}
            className="h-9 appearance-none whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] pl-2.5 pr-7 text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer"
            title="Explanation Language"
          >
            <option value="gujarati">ગુજરાતી + EN</option>
            <option value="hindi">हिन्दी + EN</option>
            <option value="english">English Only</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        </div>

        <div className="relative hidden sm:block shrink-0">
          <select
            value={level}
            onChange={(e) => onChangeLevel(e.target.value as ProficiencyLevel)}
            className="h-9 appearance-none whitespace-nowrap rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] pl-2.5 pr-7 text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer"
            title="Proficiency Level"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Workplace Pro">Workplace Pro</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
        </div>

        <div className="hidden xl:flex items-center gap-2.5 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3 text-xs font-bold tabular-nums">
          <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" /> {streakDays}d
          </span>
          <span className="h-3.5 w-px bg-[var(--border-subtle)]" />
          <span className="flex items-center gap-1 text-indigo-600 dark:text-cyan-300">
            <Award className="h-3.5 w-3.5" /> {xp} XP
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex h-9 w-9 sm:w-auto sm:px-2.5 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-xs font-semibold text-[var(--text-primary)] hover:opacity-90 transition"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-600" />
              <span className="hidden md:inline">Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden md:inline">Light</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-xs font-semibold transition ${
            keyReady
              ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-200'
          }`}
        >
          <span
            className={`hidden sm:inline-block h-2 w-2 rounded-full ${
              keyReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
            }`}
          />
          <KeyRound className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">{keyReady ? 'Connected' : 'Connect'}</span>
        </button>
      </div>
    </header>
  );
}
