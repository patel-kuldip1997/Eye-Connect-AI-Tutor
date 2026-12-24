import {
  Award,
  Flame,
  Menu,
  Moon,
  PanelLeftOpen,
  Plus,
  Settings,
  Sun,
} from 'lucide-react';
import type { MotherTongue } from '../../types';
import { PORTAL_NAV_ITEMS, type PortalTab } from './types';

interface Props {
  tab: PortalTab;
  sidebarOpen: boolean;
  motherTongue: MotherTongue;
  streakDays: number;
  xp: number;
  theme: 'light' | 'dark';
  keyReady: boolean;
  onOpenMobileMenu: () => void;
  onOpenSidebar: () => void;
  onToggleTheme: () => void;
  onOpenTopics: () => void;
  onOpenSettings: () => void;
}

export function PortalHeader({
  tab,
  sidebarOpen,
  motherTongue,
  streakDays,
  xp,
  theme,
  keyReady,
  onOpenMobileMenu,
  onOpenSidebar,
  onToggleTheme,
  onOpenTopics,
  onOpenSettings,
}: Props) {
  const current = PORTAL_NAV_ITEMS.find((n) => n.id === tab) || PORTAL_NAV_ITEMS[0];
  const langChip =
    motherTongue === 'gujarati' ? 'GU + EN' : motherTongue === 'hindi' ? 'HI + EN' : 'EN';

  return (
    <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/92 backdrop-blur-2xl px-3 sm:px-5 lg:px-6 shrink-0 shadow-sm">
      {/* Left: Drawer Trigger + Clean Page Title */}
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

      {/* Right: Sleek Minimal Utility Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Compact Language Indicator (click opens Settings) */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="hidden md:inline-flex h-8 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-2.5 text-[11px] font-bold tracking-wide text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          title="Change language in API & Settings"
        >
          {langChip}
        </button>

        {/* Streak & XP Pill */}
        <div className="hidden lg:flex items-center gap-2.5 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] px-3 text-xs font-bold tabular-nums">
          <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
            <Flame className="h-3.5 w-3.5" /> {streakDays}d
          </span>
          <span className="h-3 w-px bg-[var(--border-subtle)]" />
          <span className="flex items-center gap-1 text-indigo-600 dark:text-cyan-300">
            <Award className="h-3.5 w-3.5" /> {xp} XP
          </span>
        </div>

        {/* Primary Quick Action: New Topic */}
        {tab !== 'topics' && (
          <button
            type="button"
            onClick={onOpenTopics}
            className="hidden sm:inline-flex genz-gradient-btn h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            New Topic
          </button>
        )}

        {/* Theme Icon */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-[var(--text-primary)] hover:border-indigo-400/40 transition"
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? (
            <Moon className="h-4 w-4 text-indigo-600" />
          ) : (
            <Sun className="h-4 w-4 text-amber-400" />
          )}
        </button>

        {/* Compact Settings Icon with Live Status Dot */}
        <button
          type="button"
          onClick={onOpenSettings}
          className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition ${
            tab === 'settings'
              ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-cyan-300'
              : 'border-[var(--border-subtle)] bg-[var(--surface-glass-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-400/40'
          }`}
          title="API & Settings"
        >
          <Settings className="h-4 w-4" />
          <span
            className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--surface-elevated)] ${
              keyReady ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </button>
      </div>
    </header>
  );
}
