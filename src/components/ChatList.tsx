import { useEffect, useRef } from 'react';
import type { ChatBubbleMessage } from '../hooks/useChat';
import type { LanguageMode } from '../hooks/useSpeechRecognition';
import type { MotherTongue, TutorTurnResult } from '../types';
import { Message } from './Message';

interface ChatListProps {
  messages: ChatBubbleMessage[];
  motherTongue: MotherTongue;
  speakingMessageId: string | null;
  savedIds: Record<string, boolean>;
  isRecording: boolean;
  liveTranscript: string;
  languageMode: LanguageMode;
  starterTopics?: string[];
  disabled?: boolean;
  onSelectStarter?: (topic: string) => void;
  onReplay: (message: ChatBubbleMessage) => void;
  onStopReplay: () => void;
  onSaveMistake: (msgId: string, data: TutorTurnResult) => void;
  onPlayPhrase: (phrase: string) => void;
}

export function ChatList({
  messages,
  motherTongue,
  speakingMessageId,
  savedIds,
  isRecording,
  liveTranscript,
  languageMode,
  starterTopics = [],
  disabled,
  onSelectStarter,
  onReplay,
  onStopReplay,
  onSaveMistake,
  onPlayPhrase,
}: ChatListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, liveTranscript, isRecording]);

  return (
    <div
      ref={scrollRef}
      role="log"
      aria-live="polite"
      aria-label="Tutor conversation"
      className="flex-1 min-h-[250px] max-h-[48vh] overflow-y-auto px-3 py-4 sm:px-5 space-y-4"
    >
      {messages.length <= 1 && starterTopics.length > 0 && onSelectStarter && (
        <div className="flex flex-wrap gap-1.5 pb-1">
          {starterTopics.map((topic, idx) => (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelectStarter(topic)}
              className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface-glass-strong)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-indigo-400/50 transition disabled:opacity-50"
            >
              {topic}
            </button>
          ))}
        </div>
      )}

      {messages.map((msg) => (
        <Message
          key={msg.id}
          message={msg}
          motherTongue={motherTongue}
          isPlaying={speakingMessageId === msg.id}
          isSaved={Boolean(savedIds[msg.id])}
          onReplay={onReplay}
          onStopReplay={onStopReplay}
          onSaveMistake={onSaveMistake}
          onPlayPhrase={onPlayPhrase}
        />
      ))}

      {isRecording && (
        <div className="flex flex-col items-end">
          <div
            className="max-w-[85%] rounded-2xl border px-4 py-2.5 text-sm"
            style={{ background: 'var(--err-bg)', borderColor: 'var(--err-border)' }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--err-text)] mb-0.5">
              Live Transcript ({languageMode})
            </div>
            <p className="text-[var(--text-primary)]">
              {liveTranscript || 'Listening... speak naturally'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
