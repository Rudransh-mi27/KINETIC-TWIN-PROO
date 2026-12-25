import { Bot, Info, User } from 'lucide-react';

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export default function ChatMessage({ message, light = false }) {
  const isUser = message.role === 'user';
  const isPendingNotice = message.status === 'pending_integration';

  return (
    <div className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      {/* Avatar */}
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
          isUser
            ? light
              ? 'bg-kinetic-bg text-kinetic-accent border-kinetic-bg'
              : 'bg-kinetic-accent text-kinetic-bg border-kinetic-accent'
            : light
            ? 'bg-teal-50 text-teal-700 border-teal-200'
            : 'bg-kinetic-secondary text-kinetic-accent border-kinetic-border'
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Bubble */}
      <div className={`max-w-[82%] sm:max-w-[74%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
            isUser
              ? light
                ? 'bg-kinetic-bg text-kinetic-text border-kinetic-bg rounded-tr-sm'
                : 'bg-kinetic-accent text-kinetic-bg font-medium border-kinetic-accent rounded-tr-sm'
              : isPendingNotice
              ? light
                ? 'bg-amber-50 text-amber-950 border-amber-200 rounded-tl-sm'
                : 'bg-amber-500/10 text-amber-100 border-amber-400/30 rounded-tl-sm'
              : light
              ? 'bg-white text-kinetic-ink border-kinetic-borderLight rounded-tl-sm shadow-sm'
              : 'bg-kinetic-card text-kinetic-text border-kinetic-border rounded-tl-sm'
          }`}
        >
          {isPendingNotice && (
            <div className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-400">
              <Info className="h-3.5 w-3.5" />
              <span>Integration Pending</span>
            </div>
          )}
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>
        <span
          className={`mt-1 px-1 font-mono text-[10px] ${
            light ? 'text-kinetic-inkMuted' : 'text-kinetic-muted/75'
          }`}
        >
          {isUser ? 'You' : 'Kinetic AI Coach'} · {formatTime(message.timestamp)}
        </span>
      </div>
    </div>
  );
}
