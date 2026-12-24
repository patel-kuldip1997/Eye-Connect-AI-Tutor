import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { PORTAL_NAV_ITEMS, type PortalTab } from './types';

interface Props {
  tab: PortalTab;
  onSelectTab: (tab: PortalTab) => void;
  onOpenMore: () => void;
}

const DOCK_IDS: PortalTab[] = ['home', 'tutor', 'lessons', 'pronunciation'];

export function MobileDock({ tab, onSelectTab, onOpenMore }: Props) {
  const dockItems = DOCK_IDS.map(
    (id) => PORTAL_NAV_ITEMS.find((n) => n.id === id)!,
  );
  const moreActive = !DOCK_IDS.includes(tab);

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-2 inset-x-2.5 z-30 grid grid-cols-5 items-center rounded-3xl bg-[var(--surface-elevated)]/95 backdrop-blur-2xl p-1.5 lg:hidden shadow-2xl border border-[var(--border-subtle)]"
      style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom, 0px))' }}
    >
      {dockItems.map((item) => {
        const Icon = item.icon;
        const active = tab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[10px] font-semibold transition-colors ${
              active ? 'text-white' : 'text-[var(--text-muted)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId="mobile-dock-active"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute inset-0 rounded-2xl genz-gradient-btn"
              />
            )}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{item.shortLabel}</span>
          </button>
        );
      })}
      <button
        type="button"
        onClick={onOpenMore}
        className={`relative flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 text-[10px] font-semibold transition-colors ${
          moreActive ? 'text-white' : 'text-[var(--text-muted)]'
        }`}
      >
        {moreActive && (
          <motion.span
            layoutId="mobile-dock-active"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="absolute inset-0 rounded-2xl genz-gradient-btn"
          />
        )}
        <Menu className="relative z-10 h-4 w-4" />
        <span className="relative z-10">More</span>
      </button>
    </nav>
  );
}
