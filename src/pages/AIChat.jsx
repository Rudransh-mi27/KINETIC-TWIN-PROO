import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bot, Send, Sparkles, Trash2 } from 'lucide-react';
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

    // Send only prior conversation turns (exclude the welcome greeting and the new message)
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
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Main Chat Container */}
      <div
        className={`flex h-[calc(100vh-11rem)] min-h-[540px] flex-col overflow-hidden rounded-3xl border ${
          isLight
            ? 'bg-white border-kinetic-borderLight shadow-cardLight'
            : 'bg-kinetic-card/75 border-kinetic-border shadow-glass'
        }`}
      >
        {/* Chat Header */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${
            isLight ? 'border-kinetic-borderLight' : 'border-kinetic-border'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-kinetic-bg text-kinetic-accent border border-kinetic-accent/30">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Kinetic AI Coach</h2>
              <p className="text-xs text-emerald-400 font-medium">
                Online · English & Hinglish
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={sending}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
              isLight
                ? 'border-kinetic-borderLight text-kinetic-inkMuted hover:bg-kinetic-surface'
                : 'border-white/10 text-kinetic-muted hover:bg-white/5 hover:text-kinetic-text'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 space-y-5">
          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} light={isLight} />
          ))}

          {sending && (
            <div className="flex items-center gap-3 pl-1" role="status" aria-live="polite">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                  isLight
                    ? 'bg-teal-50 text-teal-700 border-teal-200'
                    : 'bg-kinetic-secondary text-kinetic-accent border-kinetic-border'
                }`}
              >
                <Bot className="h-4 w-4" />
              </div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-2xl rounded-tl-sm border px-4 py-3 ${
                  isLight
                    ? 'bg-white border-kinetic-borderLight'
                    : 'bg-kinetic-card border-kinetic-border'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-kinetic-accent animate-bounce [animation-delay:-0.2s]" />
                <span className="h-2 w-2 rounded-full bg-kinetic-accent animate-bounce [animation-delay:-0.1s]" />
                <span className="h-2 w-2 rounded-full bg-kinetic-accent animate-bounce" />
                <span className={`ml-1.5 text-xs ${isLight ? 'text-kinetic-inkMuted' : 'text-kinetic-muted'}`}>
                  Typing…
                </span>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className={`rounded-xl border px-4 py-2.5 text-xs ${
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

        {/* Suggested Prompts */}
        <div
          className={`border-t px-4 py-3 sm:px-6 ${
            isLight
              ? 'border-kinetic-borderLight bg-kinetic-surface/70'
              : 'border-kinetic-border bg-[#0E272F]/60'
          }`}
        >
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-kinetic-muted">
            <Sparkles className="h-3 w-3 text-kinetic-accent" />
            <span>Suggested prompts</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                disabled={sending}
                className={`rounded-full border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
                  isLight
                    ? 'border-kinetic-borderLight bg-white text-kinetic-ink hover:border-teal-600/40 hover:bg-teal-50/50'
                    : 'border-kinetic-border bg-white/[0.04] text-kinetic-muted hover:border-kinetic-accent/50 hover:text-kinetic-text'
                }`}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className={`border-t px-4 py-3.5 sm:px-6 ${
            isLight ? 'border-kinetic-borderLight bg-white' : 'border-kinetic-border bg-[#0C2229]'
          }`}
        >
          <div className="flex items-end gap-2.5">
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
              className={`max-h-28 flex-1 resize-none rounded-2xl border px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-kinetic-accent/35 ${
                isLight
                  ? 'border-kinetic-borderLight bg-kinetic-surface text-kinetic-ink placeholder:text-kinetic-inkMuted/70'
                  : 'border-kinetic-border bg-[#123139] text-kinetic-text placeholder:text-kinetic-muted/55'
              }`}
            />
            <button
              type="submit"
              disabled={trimmedLength === 0 || charCount > MAX_MESSAGE_LENGTH || sending}
              aria-label="Send message"
              className="btn-primary !h-11 !w-11 !rounded-2xl !p-0 shrink-0 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          {charCount >= 800 && (
            <p
              className={`mt-1.5 text-right font-mono text-[10px] ${
                charCount >= MAX_MESSAGE_LENGTH
                  ? 'text-rose-400'
                  : isLight
                  ? 'text-kinetic-inkMuted'
                  : 'text-kinetic-muted'
              }`}
            >
              {charCount}/{MAX_MESSAGE_LENGTH}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
