import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bot, Send, Trash2 } from 'lucide-react';
import ChatMessage from '../components/ChatMessage';
import { sendChatMessage } from '../services/api';
import { SUGGESTED_PROMPTS } from '../services/chatService';

const MAX_MESSAGE_LENGTH = 1000;

function createWelcomeMessage() {
  return {
    id: 'welcome-msg',
    role: 'assistant',
    content:
      'Welcome to **Kinetic AI Coach**! Ask me about exercise form (**squat**, **push-up**, **deadlift**, **bicep curl**), movement velocity, fatigue trends, or your recent workout sessions — in English or Hinglish.',
    timestamp: new Date().toISOString(),
  };
}

/**
 * Full-screen open AI Fitness Chat workspace (no boxed card frame).
 */
export default function AIChat() {
  const { isLight } = useOutletContext();
  const [messages, setMessages] = useState([createWelcomeMessage()]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (promptText) => {
    const raw = promptText ?? input;
    const text = raw.trim();
    if (!text || sending) return;
    if (text.length > MAX_MESSAGE_LENGTH) {
      setError(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    setError(null);

    const priorHistory = messages
      .filter((item) => item.id !== 'welcome-msg')
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const data = await sendChatMessage({
        message: text,
        history: priorHistory,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(err?.message || 'AI Coach is temporarily unavailable. Please try again shortly.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = () => {
    setError(null);
    setMessages([createWelcomeMessage()]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const trimmedLength = input.trim().length;
  const charCount = input.length;

  return (
    <div
      className={`flex h-full min-h-0 w-full flex-col ${
        isLight ? 'bg-luxe-stone text-luxe-ink' : 'bg-luxe-dark text-luxe-stone'
      }`}
    >
      {/* Slim Open Sub-Header */}
      <div
        className={`shrink-0 border-b px-4 py-3 sm:px-8 ${
          isLight ? 'border-luxe-borderLight bg-luxe-stone/90' : 'border-white/10 bg-luxe-dark/90'
        }`}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-luxe-lime text-luxe-ink">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight">Kinetic AI Coach</h1>
              <p className={`flex items-center gap-1.5 text-[11px] font-medium ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Online · English &amp; Hinglish
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={sending}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
              isLight
                ? 'border-luxe-borderLight bg-white text-luxe-inkMuted hover:text-luxe-ink'
                : 'border-white/12 bg-luxe-surface text-luxe-muted hover:border-luxe-lime/40 hover:text-luxe-stone'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        </div>
      </div>

      {/* Full-Width Scrollable Open Message Canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-4 sm:px-8 sm:py-6">
        <div className="mx-auto max-w-4xl space-y-6">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} light={isLight} />
          ))}

          {sending && (
            <div className="flex items-center gap-3 pl-1" role="status" aria-live="polite">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  isLight
                    ? 'bg-white text-luxe-ink border-luxe-borderLight'
                    : 'bg-luxe-surface text-luxe-lime border-white/12'
                }`}
              >
                <Bot className="h-4 w-4" />
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border px-4 py-3 ${
                  isLight
                    ? 'bg-white border-luxe-borderLight'
                    : 'bg-luxe-surface border-white/12'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-luxe-lime animate-bounce [animation-delay:-0.2s]" />
                <span className="h-2 w-2 rounded-full bg-luxe-lime animate-bounce [animation-delay:-0.1s]" />
                <span className="h-2 w-2 rounded-full bg-luxe-lime animate-bounce" />
                <span className={`ml-1.5 text-xs ${isLight ? 'text-luxe-inkMuted' : 'text-luxe-muted'}`}>
                  Typing…
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className={`rounded-2xl border px-4 py-3 text-xs ${
                isLight
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-rose-400/35 bg-rose-500/10 text-rose-200'
              }`}
            >
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      {/* Floating Bottom Composer Dock */}
      <div
        className={`shrink-0 border-t px-3 pt-2.5 pb-3 sm:px-8 sm:pt-3 sm:pb-6 ${
          isLight
            ? 'border-luxe-borderLight bg-luxe-stone/95'
            : 'border-white/10 bg-luxe-dark/95'
        }`}
      >
        <div className="mx-auto max-w-4xl space-y-3">
          {/* Prompt Suggestion Chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                disabled={sending}
                className={`whitespace-nowrap shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  isLight
                    ? 'border-luxe-borderLight bg-white text-luxe-ink hover:border-luxe-ink/30'
                    : 'border-white/12 bg-luxe-surface text-luxe-muted hover:border-luxe-lime/50 hover:text-luxe-stone'
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className={`flex items-end gap-2.5 rounded-3xl border p-2 pl-5 shadow-soft transition-colors focus-within:border-luxe-lime/60 ${
              isLight
                ? 'border-luxe-borderLight bg-white'
                : 'border-white/15 bg-luxe-surface'
            }`}
          >
            <textarea
              rows={1}
              maxLength={MAX_MESSAGE_LENGTH}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask Kinetic AI Coach about technique, velocity, or fatigue…"
              className={`max-h-32 flex-1 resize-none bg-transparent py-2.5 text-sm focus:outline-none ${
                isLight
                  ? 'text-luxe-ink placeholder:text-luxe-inkMuted/70'
                  : 'text-luxe-stone placeholder:text-luxe-muted/60'
              }`}
            />
            <button
              type="submit"
              disabled={trimmedLength === 0 || charCount > MAX_MESSAGE_LENGTH || sending}
              aria-label="Send message"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-luxe-lime text-luxe-ink transition-all hover:bg-luxe-limeHover disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>

          {charCount >= 800 && (
            <p
              className={`text-right font-mono text-[10px] ${
                charCount >= MAX_MESSAGE_LENGTH
                  ? 'text-rose-500'
                  : isLight
                  ? 'text-luxe-inkMuted'
                  : 'text-luxe-muted'
              }`}
            >
              {charCount}/{MAX_MESSAGE_LENGTH}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
