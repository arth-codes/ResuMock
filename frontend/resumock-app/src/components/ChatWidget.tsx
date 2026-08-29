import { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '../types';
import Markdown from './Markdown';

interface AiCoachProps {
  initialMessages?: ChatMessage[];
  placeholder?: string;
  title?: string;
  titleIcon?: string;
  /** When supplied, called with the user's message; the resolved string is shown as the AI reply. */
  onSend?: (text: string) => Promise<string>;
}

export function AiCoach({
  initialMessages = [],
  placeholder = 'Ask a follow-up question...',
  title = 'AI Coach',
  titleIcon = 'smart_toy',
  onSend,
}: AiCoachProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, open]);

  // Prevent body scroll when overlay is open on mobile
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setInput('');
    setIsTyping(true);

    try {
      let reply: string;
      if (onSend) {
        reply = await onSend(text);
      } else {
        // Fallback mock for contexts without a real backend handler
        await new Promise(r => setTimeout(r, 1200));
        reply = `Great question about "${text.slice(0, 60)}${text.length > 60 ? '...' : ''}". In a real session, our AI would provide contextual feedback scoped to this report's questions and your specific answers.`;
      }
      setMessages(prev => [...prev, { role: 'ai', content: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'ai', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setIsTyping(false);
    }
  }

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setOpen(prev => !prev)}
        title={open ? 'Close AI Coach' : 'Open AI Coach'}
        aria-label={open ? 'Close AI Coach' : 'Open AI Coach'}
        className="fixed bottom-20 right-5 md:bottom-6 md:right-6 w-13 h-13 rounded-full bg-gradient-to-r from-[var(--color-secondary)] to-[var(--color-secondary-light)] shadow-2xl flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-transform z-50"
        style={{ width: '52px', height: '52px' }}
      >
        <span className="material-symbols-outlined text-xl">
          {open ? 'close' : 'smart_toy'}
        </span>
      </button>

      {/* Backdrop — visible on both mobile & desktop when panel is open */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Panel — desktop: right-side sliding drawer; mobile: near-full-screen overlay modal */}
      <div
        className={`
          fixed z-50 transition-all duration-300 ease-in-out
          flex flex-col
          bg-[var(--color-surface-high)] border border-[var(--color-secondary)]/30 shadow-2xl
          ${open ? 'opacity-100 translate-x-0 pointer-events-auto' : 'opacity-0 translate-x-full pointer-events-none'}
          /* Mobile: overlay modal with margins */ 
          inset-x-3 top-14 bottom-20 rounded-2xl
          /* Desktop override: right-side drawer */
          md:inset-x-auto md:top-0 md:bottom-0 md:right-0 md:w-[360px] md:rounded-none md:rounded-l-2xl md:border-y-0 md:border-r-0
        `}
      >
        {/* Panel Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--color-outline-variant)]/40 shrink-0 bg-[var(--color-surface-highest)] rounded-t-2xl md:rounded-tl-2xl md:rounded-tr-none">
          <div className="flex items-center gap-2 text-[var(--color-secondary-light)]">
            <span className="material-symbols-outlined text-xl">{titleIcon}</span>
            <h3 className="text-sm font-bold text-[var(--color-on-surface)]">{title}</h3>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-full hover:bg-[var(--color-surface-container)] transition-colors text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]"
            aria-label="Close AI Coach panel"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 py-8 text-center">
              <div className="w-14 h-14 rounded-full bg-[var(--color-secondary)]/15 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl text-[var(--color-secondary-light)]">smart_toy</span>
              </div>
              <p className="text-xs text-[var(--color-on-surface-variant)] max-w-[220px] leading-relaxed">
                Ask your AI Coach anything about your session, report, or interview strategy.
              </p>
            </div>
          )}
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'justify-end' : ''}`}>
              {msg.role === 'ai' && (
                <span className="text-xs font-bold text-[var(--color-primary)] shrink-0 pt-0.5">AI:</span>
              )}
              <div
                className={`p-3 rounded-xl text-xs text-[var(--color-on-surface)] max-w-[85%] ${
                  msg.role === 'ai'
                    ? 'bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)]'
                    : 'bg-[var(--color-secondary)]/20 border border-[var(--color-secondary)]/30'
                }`}
              >
                {msg.role === 'ai'
                  ? <Markdown>{String(msg.content)}</Markdown>
                  : String(msg.content)}
              </div>
              {msg.role === 'user' && (
                <span className="text-xs font-bold text-[var(--color-secondary-light)] shrink-0 pt-0.5">You:</span>
              )}
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-2">
              <span className="text-xs font-bold text-[var(--color-primary)] shrink-0 pt-0.5">AI:</span>
              <div className="p-3 rounded-xl text-xs bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="flex gap-2 p-3 border-t border-[var(--color-outline-variant)]/40 shrink-0 bg-[var(--color-surface-high)]">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-xs text-[var(--color-on-surface)] outline-none focus:border-[var(--color-primary)] transition-colors placeholder:text-[var(--color-on-surface-variant)]"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="inline-flex items-center justify-center gap-1 rounded-full font-bold cursor-pointer transition-all duration-200 px-3 py-2 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </div>
    </>
  );
}

// Legacy ChatWidget — kept for backward compat, now wraps AiCoach
export function ChatWidget(props: AiCoachProps) {
  return <AiCoach {...props} />;
}

// Legacy FloatingChatButton — no longer standalone; kept to avoid import errors
export function FloatingChatButton({ onClick }: { onClick?: () => void }) {
  return (
    <button
      onClick={onClick}
      title="Ask AI Assistant"
      className="fixed bottom-20 right-5 md:bottom-6 md:right-6 w-13 h-13 rounded-full bg-gradient-to-r from-[var(--color-secondary)] to-[var(--color-secondary-light)] shadow-xl flex items-center justify-center text-white hover:scale-110 transition-transform active:scale-95 z-50"
      style={{ width: '52px', height: '52px' }}
    >
      <span className="material-symbols-outlined text-xl">bolt</span>
    </button>
  );
}
