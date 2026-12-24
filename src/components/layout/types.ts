import {
  AudioLines,
  BookmarkCheck,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  MessagesSquare,
  Mic,
  Settings,
  Sparkles,
} from 'lucide-react';

export type PortalTab =
  | 'home'
  | 'tutor'
  | 'topics'
  | 'lessons'
  | 'pronunciation'
  | 'stimuler'
  | 'roleplay'
  | 'vault'
  | 'settings';

export interface NavItemConfig {
  id: PortalTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  iconTone: string;
  group: 'Learn' | 'Practice' | 'Library & Setup';
  badge?: string;
}

export const PORTAL_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    label: 'Dashboard',
    shortLabel: 'Home',
    subtitle: 'Overview, streak & daily progress',
    icon: LayoutDashboard,
    iconTone: 'text-indigo-500 dark:text-indigo-300',
    group: 'Learn',
  },
  {
    id: 'tutor',
    label: 'Talk with Sophia',
    shortLabel: 'Sophia',
    subtitle: 'Live AI voice & chat practice',
    icon: Mic,
    iconTone: 'text-cyan-500 dark:text-cyan-300',
    group: 'Learn',
  },
  {
    id: 'topics',
    label: 'Daily Topic Studio',
    shortLabel: 'Topics',
    subtitle: 'Fresh daily & custom topic chats',
    icon: Sparkles,
    iconTone: 'text-amber-500 dark:text-amber-300',
    group: 'Learn',
    badge: 'New',
  },
  {
    id: 'lessons',
    label: '10-Day Course',
    shortLabel: 'Course',
    subtitle: 'Basic to Advance step-by-step path',
    icon: GraduationCap,
    iconTone: 'text-emerald-500 dark:text-emerald-300',
    group: 'Learn',
  },
  {
    id: 'pronunciation',
    label: 'Speaking & Accent',
    shortLabel: 'Accent',
    subtitle: 'Clear sounds, rhythm & shadowing',
    icon: AudioLines,
    iconTone: 'text-violet-500 dark:text-violet-300',
    group: 'Practice',
  },
  {
    id: 'stimuler',
    label: 'Speech Score & IELTS',
    shortLabel: 'Score',
    subtitle: '60s fluency analysis & band score',
    icon: Gauge,
    iconTone: 'text-rose-500 dark:text-rose-300',
    group: 'Practice',
  },
  {
    id: 'roleplay',
    label: 'Real-Life Roleplay',
    shortLabel: 'Scenes',
    subtitle: 'Interviews, office & travel scenes',
    icon: MessagesSquare,
    iconTone: 'text-sky-500 dark:text-sky-300',
    group: 'Practice',
  },
  {
    id: 'vault',
    label: 'Saved Mistakes',
    shortLabel: 'Notes',
    subtitle: 'Review & fix repeated errors',
    icon: BookmarkCheck,
    iconTone: 'text-teal-500 dark:text-teal-300',
    group: 'Library & Setup',
  },
  {
    id: 'settings',
    label: 'API & Settings',
    shortLabel: 'Setup',
    subtitle: 'Gemini key, Telegram & preferences',
    icon: Settings,
    iconTone: 'text-slate-500 dark:text-slate-300',
    group: 'Library & Setup',
  },
];

export const TELEGRAM_BOT_URL = 'https://t.me/sophia_gujarat_bot';
