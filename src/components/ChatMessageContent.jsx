import React from 'react';

/**
 * Lightweight inline formatter for AI chat bubbles (no external markdown library).
 * Supports **bold**, *italic*, bullet lines, numbered lists, and > blockquotes.
 */
function renderInline(text) {
  const parts = [];
  let remaining = text;
  let key = 0;

  while (remaining.length > 0) {
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/);
    const italicMatch = remaining.match(/\*([^*]+?)\*/);

    let next = null;
    let type = null;

    if (boldMatch && (!italicMatch || boldMatch.index <= italicMatch.index)) {
      next = boldMatch;
      type = 'bold';
    } else if (italicMatch) {
      next = italicMatch;
      type = 'italic';
    }

    if (!next) {
      parts.push(<React.Fragment key={key++}>{remaining}</React.Fragment>);
      break;
    }

    if (next.index > 0) {
      parts.push(
        <React.Fragment key={key++}>{remaining.slice(0, next.index)}</React.Fragment>
      );
    }

    if (type === 'bold') {
      parts.push(
        <strong key={key++} className="font-semibold text-[#0F172A] dark:text-white">
          {next[1]}
        </strong>
      );
    } else {
      parts.push(
        <em key={key++} className="italic opacity-90">
          {next[1]}
        </em>
      );
    }

    remaining = remaining.slice(next.index + next[0].length);
  }

  return parts;
}

export default function ChatMessageContent({ content = '', isUser = false }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap text-sm leading-relaxed">{content}</p>;
  }

  const lines = content.split('\n');
  const blocks = [];
  let listBuffer = [];
  let listType = null;

  const flushList = (idx) => {
    if (listBuffer.length === 0) return;
    if (listType === 'ol') {
      blocks.push(
        <ol key={`ol_${idx}`} className="my-1.5 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
          {listBuffer.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul key={`ul_${idx}`} className="my-1.5 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {listBuffer.map((item, i) => (
            <li key={i}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    }
    listBuffer = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      blocks.push(<div key={`sp_${idx}`} className="h-2" />);
      return;
    }

    if (/^[-•]\s+/.test(line)) {
      if (listType && listType !== 'ul') flushList(idx);
      listType = 'ul';
      listBuffer.push(line.replace(/^[-•]\s+/, ''));
      return;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (listType && listType !== 'ol') flushList(idx);
      listType = 'ol';
      listBuffer.push(line.replace(/^\d+\.\s+/, ''));
      return;
    }

    flushList(idx);

    if (line.startsWith('> ')) {
      blocks.push(
        <blockquote
          key={`bq_${idx}`}
          className="my-1.5 border-l-2 border-[#2563EB] bg-slate-50 px-3 py-1.5 text-sm italic text-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
      return;
    }

    blocks.push(
      <p key={`p_${idx}`} className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
        {renderInline(line)}
      </p>
    );
  });

  flushList('end');

  return <div className="space-y-0.5">{blocks}</div>;
}
