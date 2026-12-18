import { Briefcase, MessageSquare, Volume2 } from 'lucide-react';
import type { MotherTongue, RoleplayScenario } from '../types';
import { playSpeechAudio } from '../lib/audio';

interface Props {
  scenarios: RoleplayScenario[];
  motherTongue: MotherTongue;
  apiKeyHeader?: string;
  onStartRoleplay: (scenario: RoleplayScenario) => void;
}

export function RoleplayArena({
  scenarios,
  motherTongue,
  apiKeyHeader,
  onStartRoleplay,
}: Props) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          Real-Life Roleplay Practice
        </div>
        <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
          Practice Real Situations Before They Happen
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose a scenario to rehearse with your speaking partner in Live Voice or Guided Q&A mode.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {scenarios.map((s) => (
          <div
            key={s.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-5 transition hover:border-indigo-300 dark:hover:border-indigo-500/60"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {s.badge}
                </span>
                <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {s.level}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">{s.title}</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{s.goal}</p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950 p-3 text-xs space-y-1">
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Partner Role: </span>
                  <span className="text-slate-800 dark:text-slate-200 font-medium">
                    {s.tutorRole}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400">Your Role: </span>
                  <span className="text-indigo-700 dark:text-indigo-300 font-medium">
                    {s.userRole}
                  </span>
                </div>
              </div>

              {motherTongue !== 'english' && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                  {motherTongue === 'gujarati' ? s.gujaratiTip : s.hindiTip}
                </p>
              )}

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Useful Starters
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.keyPhrases.map((kp, i) => (
                    <button
                      key={i}
                      onClick={() => void playSpeechAudio({ text: kp, apiKeyHeader })}
                      className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Volume2 className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                      {kp}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => onStartRoleplay(s)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-800"
            >
              <MessageSquare className="h-4 w-4" />
              Start Roleplay
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
