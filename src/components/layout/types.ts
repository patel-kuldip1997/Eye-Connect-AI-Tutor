import {
  AudioLines,
  BookMarked,
  Briefcase,
  Gauge,
  GraduationCap,
  Home,
  MessageSquare,
} from 'lucide-react';

export type PortalTab =
  | 'home'
  | 'tutor'
  | 'lessons'
  | 'pronunciation'
  | 'stimuler'
  | 'roleplay'
  | 'vault';

export interface NavItemConfig {
  id: PortalTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: typeof Home;
  group: 'Core' | 'Practice' | 'Review';
}

export const PORTAL_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    label: 'Overview',
    shortLabel: 'Home',
    subtitle: 'Your daily English dashboard',
    icon: Home,
    group: 'Core',
  },
  {
    id: 'tutor',
    label: 'Sophia AI Tutor',
    shortLabel: 'Sophia',
    subtitle: 'Live voice & grammar coaching',
    icon: MessageSquare,
    group: 'Core',
  },
  {
    id: 'lessons',
    label: '10-Day Course',
    shortLabel: 'Course',
    subtitle: 'Basic to Advance structured path',
    icon: GraduationCap,
    group: 'Core',
  },
  {
    id: 'pronunciation',
    label: 'Pronunciation Lab',
    shortLabel: 'Sounds',
    subtitle: 'Clarity, stress & shadowing drills',
    icon: AudioLines,
    group: 'Practice',
  },
  {
    id: 'stimuler',
    label: 'Speech Lab & IELTS',
    shortLabel: 'Lab',
    subtitle: '60s speech analysis & band score',
    icon: Gauge,
    group: 'Practice',
  },
  {
    id: 'roleplay',
    label: 'Roleplay Arena',
    shortLabel: 'Roleplay',
    subtitle: 'Real-world interviews & daily scenes',
    icon: Briefcase,
    group: 'Practice',
  },
  {
    id: 'vault',
    label: 'Mistake Notebook',
    shortLabel: 'Vault',
    subtitle: 'Review & master saved fixes',
    icon: BookMarked,
    group: 'Review',
  },
];

export const TELEGRAM_BOT_URL = 'https://t.me/sophia_gujarat_bot';
