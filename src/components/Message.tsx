import { HelpCircle, Loader2, Square, Volume2 } from 'lucide-react';
import type { ChatBubbleMessage } from '../hooks/useChat';
import type { MotherTongue, TutorTurnResult } from '../types';
import { CorrectionCard } from './CorrectionCard';

interface MessageProps {
  message: ChatBubbleMessage;
  motherTongue: MotherTongue;
  isPlaying: boolean;
  isSaved?: boolean;
  onReplay: (message: ChatBubbleMessage) => void;
  onStopReplay: () => void;
  onSaveMistake: (msgId: string, data: TutorTurnResult) => void;
  onPlayPhrase: (phrase: string) => void;
}

export function Message({
  message,
  motherTongue,
  isPlaying,
  isSaved,
  onReplay,
  onStopReplay,
  onSaveMistake,
  onPlayPhrase,
}: MessageProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`msg-enter flex flex-col gap-2.5 ${isUser ? 'items-end' : 'items-start'}`}>
      <div className={`flex items-end gap-2 max-w-[92%] sm:max-w-[82%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {!isUser && (
          <div
            aria-hidden="true"
            style={{ background: isPlaying ? 'var(--orb-speaking)' : 'var(--orb-idle)' }}
            className={`relative h-7 w-7 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold text-white shadow-sm ${
              isPlaying ? 'ring-2 ring-emerald-400/60' : ''
            }`}
          >
            S
          </div>
        )}

        <div
          className={`rounded-3xl px-4 py-3 text-sm leading-relaxed space-y-2 transition ${
            isUser
              ? 'rounded-br-md text-white shadow-lg'
              : 'rounded-bl-md glass-panel text-[var(--text-primary)]'
          }`}
          style={isUser ? { background: 'var(--surface-user-bubble)' } : undefined}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              {message.text ? (
                <p className="whitespace-pre-wrap break-words font-medium">{message.text}</p>
              ) : (
                <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                  Sophia is thinking...
                </span>
              )}

              {motherTongue !== 'english' && message.textNative && (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {message.textNative}
                </p>
              )}
            </div>

            {!isUser && message.text && (
              <button
                type="button"
                onClick={() => (isPlaying ? onStopReplay() : onReplay(message))}
                aria-label={isPlaying ? 'Stop audio replay' : 'Replay AI message'}
                title={isPlaying ? 'Stop replay' : 'Replay voice'}
                className="shrink-0 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] p-2 text-[var(--text-secondary)] hover:text-indigo-500 dark:hover:text-cyan-300 transition"
              >
                {isPlaying ? (
                  <Square className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          {message.followUpQuestion && (
            <div className="flex items-start gap-2 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 px-3 py-2 text-xs">
              <HelpCircle className="h-4 w-4 shrink-0 text-indigo-500 dark:text-cyan-400 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold text-[var(--text-primary)]">
                  {message.followUpQuestion}
                </div>
                {motherTongue !== 'english' && message.followUpQuestionNative && (
                  <div className="text-[var(--text-secondary)]">{message.followUpQuestionNative}</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {message.turnData && (
        <div className="pl-0 sm:pl-9 w-full">
          <CorrectionCard
            turnData={message.turnData}
            saved={isSaved}
            onSave={() => onSaveMistake(message.id, message.turnData!)}
            onPlayPhrase={onPlayPhrase}
          />
        </div>
      )}
    </div>
  );
}
