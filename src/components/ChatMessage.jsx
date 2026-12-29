import { Bot, User } from 'lucide-react';

function formatTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

/**
 * Safely renders inline **bold** and `code` segments as React elements (no raw HTML).
 */
function renderInline(text, keyPrefix) {
  const segments = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      segments.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      segments.push(
        <code
          key={`${keyPrefix}-c-${idx}`}
          className="rounded bg-black/15 px-1 py-0.5 font-mono text-[0.85em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
    idx += 1;
  }

  if (lastIndex < text.length) {
    segments.push(text.slice(lastIndex));
  }
  return segments;
}

/**
 * Safely renders basic Markdown (bullet lists, numbered lists, **bold**, paragraphs).
 */
function renderMarkdown(content) {
  const lines = String(content ?? '').split('\n');
  const blocks = [];
  let listItems = [];
  let listType = null; // 'ul' | 'ol'

  const flushList = (keyIdx) => {
    if (listItems.length === 0) return;
    if (listType === 'ol') {
      blocks.push(
        <ol key={`ol-${keyIdx}`} className="list-decimal pl-5 space-y-1">
          {listItems.map((item, i) => (
            <li key={`li-${keyIdx}-${i}`}>{renderInline(item, `ol-${keyIdx}-${i}`)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul-${keyIdx}`} className="list-disc pl-5 space-y-1">
          {listItems.map((item, i) => (
            <li key={`li-${keyIdx}-${i}`}>{renderInline(item, `ul-${keyIdx}-${i}`)}</li>
          ))}
        </ul>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
    const orderedMatch = trimmed.match(/^\d+[.)]\s+(.*)$/);

    if (bulletMatch) {
      if (listType === 'ol') flushList(index);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
    } else if (orderedMatch) {
      if (listType === 'ul') flushList(index);
      listType = 'ol';
      listItems.push(orderedMatch[1]);
    } else {
      flushList(index);
      if (trimmed.length > 0) {
        blocks.push(
          <p key={`p-${index}`} className="leading-relaxed">
            {renderInline(trimmed, `p-${index}`)}
          </p>
        );
      }
    }
  });

  flushList(lines.length);
  return blocks;
}

export default function ChatMessage({ message, light = false }) {
  const isUser = message.role === 'user';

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
      <div className={`max-w-[88%] sm:max-w-[74%] min-w-0 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          className={`rounded-2xl px-4 py-3 text-sm leading-relaxed border space-y-2 ${
            isUser
              ? light
                ? 'bg-kinetic-bg text-kinetic-text border-kinetic-bg rounded-tr-sm'
                : 'bg-kinetic-accent text-kinetic-bg font-medium border-kinetic-accent rounded-tr-sm'
              : light
              ? 'bg-white text-kinetic-ink border-kinetic-borderLight rounded-tl-sm shadow-sm'
              : 'bg-kinetic-card text-kinetic-text border-kinetic-border rounded-tl-sm'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            renderMarkdown(message.content)
          )}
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
