import { motion } from 'framer-motion';
import { Mic, MessageCircle, Sparkles, Volume2 } from 'lucide-react';

export function HeroGraphic({ onTalkClick }: { onTalkClick: () => void }) {
  const waveHeights = [28, 52, 76, 44, 92, 60, 82, 38, 66, 48, 30];

  return (
    <div className="relative hidden md:flex items-center justify-center min-h-[250px] lg:min-h-[280px] select-none">
      {/* Ambient aura halos */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-56 w-56 rounded-full bg-indigo-500/20 dark:bg-indigo-500/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-40 w-40 translate-x-12 -translate-y-8 rounded-full bg-cyan-400/25 blur-3xl"
      />

      {/* Concentric animated rings */}
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="absolute h-56 w-56 rounded-full border border-dashed border-indigo-400/35 dark:border-cyan-400/25"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.08, 1], opacity: [0.45, 0.2, 0.45] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute h-44 w-44 rounded-full border border-violet-400/35 dark:border-indigo-400/35"
      />

      {/* Central clickable Holographic Sophia Orb */}
      <motion.button
        type="button"
        onClick={onTalkClick}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Start speaking with Sophia"
        className="relative z-10 flex h-32 w-32 flex-col items-center justify-center rounded-full orb-idle-breathe text-white cursor-pointer border border-white/30"
        style={{ background: 'var(--orb-idle)' }}
      >
        <div className="flex items-end gap-[3px] h-8 mb-1">
          {waveHeights.map((h, i) => (
            <span
              key={i}
              className="w-[3px] rounded-full bg-white/90 voice-bar"
              style={{
                height: `${h * 0.34}px`,
                animationDelay: `${i * 0.08}s`,
                animationDuration: `${0.7 + (i % 3) * 0.18}s`,
              }}
            />
          ))}
        </div>
        <span className="text-[11px] font-bold tracking-wide uppercase opacity-95 flex items-center gap-1">
          <Mic className="h-3 w-3" /> Tap to Speak
        </span>
      </motion.button>

      {/* Floating Glass Micro-Card: Top Left */}
      <div className="float-slow absolute top-3 left-2 lg:left-4 z-20 glass-panel-strong rounded-2xl px-3 py-2 flex items-center gap-2 border border-white/40 dark:border-white/15">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <div className="leading-tight">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Path
          </div>
          <div className="text-xs font-bold text-[var(--text-primary)]">Zero → Advance</div>
        </div>
      </div>

      {/* Floating Glass Micro-Card: Top Right */}
      <div className="float-slow-delay absolute top-8 right-0 lg:right-2 z-20 glass-panel-strong rounded-2xl px-3 py-2 flex items-center gap-2 border border-white/40 dark:border-white/15">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
          <MessageCircle className="h-3.5 w-3.5" />
        </span>
        <div className="leading-tight">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Telegram
          </div>
          <div className="text-xs font-bold text-[var(--text-primary)]">Free 24×7 Bot</div>
        </div>
      </div>

      {/* Floating Glass Micro-Card: Bottom */}
      <div className="float-slow absolute bottom-2 right-6 lg:right-10 z-20 glass-panel-strong rounded-2xl px-3 py-2 flex items-center gap-2 border border-white/40 dark:border-white/15">
        <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-cyan-300">
          <Volume2 className="h-3.5 w-3.5" />
        </span>
        <div className="leading-tight">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Smart Fix
          </div>
          <div className="text-xs font-bold text-[var(--text-primary)]">ગુજરાતી + English</div>
        </div>
      </div>
    </div>
  );
}
