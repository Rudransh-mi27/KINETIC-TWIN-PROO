import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bot, Info, Loader2, Send, Sparkles, Trash2 } from 'lucide-react';
import ChatMessage from '../components/ChatMessage';
import {
  isAIChatConfigured,
  sendCoachMessage,
  SUGGESTED_PROMPTS,
} from '../services/chatService';

const INITIAL_MESSAGE = {
  id: 'welcome-msg',
  role: 'assistant',
  status: isAIChatConfigured() ? 'delivered' : 'pending_integration',
  content: isAIChatConfigured()
    ? 'Welcome to Kinetic AI Coach. Ask about exercise technique, velocity tracking, or understanding your workout trends.'
    : 'Welcome to Kinetic AI Coach. Please note that live AI chat integration is currently pending because the supplied backend contract does not yet expose a chat endpoint. You can explore the interface and test suggested prompts below — responses will transparently reflect the unconfigured integration state.',
  timestamp: new Date().toISOString(),
};

export default function AIChat() {
  const { isLight } = useOutletContext();
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);

  const configured = isAIChatConfigured();

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    setError(null);
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const reply = await sendCoachMessage({
        message: text,
        history: nextHistory,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          status: reply.status,
          content: reply.content,
          timestamp: reply.timestamp,
        },
      ]);
    } catch (err) {
      setError(err?.message || 'Unable to send message to the configured chat service.');
    } finally {
      setSending(false);
    }
  };

  const handleClear = () => {
    setError(null);
    setMessages([{ ...INITIAL_MESSAGE, timestamp: new Date().toISOString() }]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Integration Status Banner */}
      {!configured && (
        <div
          className={`flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed ${
            isLight
              ? 'border-amber-200 bg-amber-50 text-amber-900'
              : 'border-amber-400/35 bg-amber-500/10 text-amber-200'
          }`}
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <p className="font-semibold">
              AI Chat Backend Integration Pending
            </p>
            <p className="mt-0.5 opacity-90">
              No chat endpoint exists in the current backend API documentation, and no private API
              keys are stored in frontend code. Configure{' '}
              <code className="font-mono font-semibold">VITE_AI_CHAT_ENDPOINT</code> inside{' '}
              <code className="font-mono">.env</code> once your backend developer exposes a chat
              route to activate real AI responses in <code className="font-mono">src/services/chatService.js</code>.
            </p>
          </div>
        </div>
      )}

      {/* Main Chat Container */}
      <div
        className={`flex h-[calc(100vh-14.5rem)] min-h-[520px] flex-col overflow-hidden rounded-3xl border ${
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
              <p
                className={`text-xs ${
                  configured
                    ? 'text-emerald-400'
                    : isLight
                    ? 'text-amber-700'
                    : 'text-amber-300'
                }`}
              >
                {configured ? 'Connected to configured endpoint' : 'Integration pending · Frontend UI active'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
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
            <div className="flex items-center gap-2.5 text-xs text-kinetic-muted pl-1">
              <Loader2 className="h-4 w-4 animate-spin text-kinetic-accent" />
              <span>Kinetic AI Coach is processing your request…</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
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
              value={input}
              onChange={(e) => setInput(e.target.value)}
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
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="btn-primary !h-11 !w-11 !rounded-2xl !p-0 shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
