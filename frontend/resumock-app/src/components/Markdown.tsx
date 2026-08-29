import type { ReactNode } from 'react';

// Lightweight, dependency-free markdown renderer for AI chat replies.
// Supports the block syntax the AI coach is instructed to emit: headings,
// fenced code blocks, ordered/unordered lists, pipe tables, blockquotes,
// inline code, bold, italic, links, and paragraphs.
// Renders real React elements (no dangerouslySetInnerHTML / raw HTML).

const CODE_BLOCK_RE = /^```(\w*)\s*$/;
const HEADING_RE = /^(#{1,3})\s+(.*)$/;
const HR_RE = /^\s*(-{3,}|\*{3,})\s*$/;
const BLOCKQUOTE_RE = /^\s*>\s?(.*)$/;
const UNORDERED_RE = /^\s*[-*+]\s+(.*)$/;
const ORDERED_RE = /^\s*\d+[.)]\s+(.*)$/;
const TABLE_ROW_RE = /^\s*\|(.+)\|\s*$/;
const TABLE_SEPARATOR_RE = /^\s*\|?[\s:|-]+\|?\s*$/;

type InlineToken = { type: 'text'; value: string } | { type: 'node'; node: ReactNode };

// Private-use code points act as collision-safe sentinels for deferred inline-code
// substitution (kept out of the public Unicode space to avoid clashing with real text).
const CODE_MARK_START = '\uE000';
const CODE_MARK_END = '\uE001';

function inlineCode(value: string): string {
  return value.replace(/`([^`]+)`/g, `${CODE_MARK_START}$1${CODE_MARK_END}`);
}

function renderInline(raw: string): ReactNode[] {
  const tokens: InlineToken[] = [];
  let cursor = 0;
  let current = '';

  const flushText = () => {
    if (current) {
      tokens.push({ type: 'text', value: current });
      current = '';
    }
  };

  while (cursor < raw.length) {
    const ch = raw[cursor];

    if (ch === '`') {
      const end = raw.indexOf('`', cursor + 1);
      if (end !== -1) {
        flushText();
        tokens.push({ type: 'node', node: (
          <code key={`c${tokens.length}`} className="px-1 py-0.5 rounded bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] text-[10px] text-[var(--color-primary)]">
            {raw.slice(cursor + 1, end)}
          </code>
        ) });
        cursor = end + 1;
        continue;
      }
    }

    if (ch === '[') {
      const close = raw.indexOf(']', cursor + 1);
      const openParen = close !== -1 ? raw.indexOf('(', close + 1) : -1;
      const closeParen = openParen !== -1 ? raw.indexOf(')', openParen + 1) : -1;
      if (close !== -1 && openParen === close + 1 && closeParen !== -1) {
        flushText();
        const text = raw.slice(cursor + 1, close);
        const href = raw.slice(openParen + 1, closeParen);
        tokens.push({ type: 'node', node: (
          <a key={`a${tokens.length}`} href={href} target="_blank" rel="noreferrer" className="text-[var(--color-primary)] underline">
            {renderInline(text)}
          </a>
        ) });
        cursor = closeParen + 1;
        continue;
      }
    }

    if (ch === '*' || ch === '_') {
      // Bold **...** or italic *...* / _..._
      const isBold = raw.startsWith('**', cursor) || raw.startsWith('__', cursor);
      const marker = isBold ? 2 : 1;
      const delimiter = isBold ? '**' : ch;
      const altDelimiter = isBold ? '__' : ch === '*' ? '_' : '*';
      const end = raw.indexOf(delimiter, cursor + marker);
      const altEnd = raw.indexOf(altDelimiter, cursor + marker);
      const mEnd = end !== -1 && (altEnd === -1 || end < altEnd) ? end : altEnd;
      if (mEnd !== -1) {
        flushText();
        const inner = raw.slice(cursor + marker, mEnd);
        const node = isBold
          ? <strong key={`b${tokens.length}`} className="font-bold">{renderInline(inner)}</strong>
          : <em key={`i${tokens.length}`} className="italic">{renderInline(inner)}</em>;
        tokens.push({ type: 'node', node });
        cursor = mEnd + marker;
        continue;
      }
    }

    current += ch;
    cursor += 1;
  }

  flushText();

  const out: ReactNode[] = [];
  for (const t of tokens) {
    if (t.type === 'text' && !t.value.includes(CODE_MARK_START)) out.push(t.value);
    else if (t.type === 'node') out.push(t.node);
    else {
      // Inline-code sentinels discovered after tokenizing bold/link
      const re = new RegExp(`(${CODE_MARK_START}.*?${CODE_MARK_END})`, 'g');
      const parts = t.value.split(re).filter(Boolean);
      parts.forEach((p, i) => {
        if (p.startsWith(CODE_MARK_START) && p.endsWith(CODE_MARK_END)) {
          out.push(
            <code key={`ic${i}`} className="px-1 py-0.5 rounded bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] text-[10px] text-[var(--color-primary)]">
              {p.slice(1, -1)}
            </code>
          );
        } else {
          out.push(p);
        }
      });
    }
  }
  return out;
}

function buildTableCell(content: string, isHeader: boolean): ReactNode {
  const text = content.trim().replace(/\\\|/g, '|');
  return isHeader
    ? <th key={text} className="px-2 py-1 text-left font-bold">{renderInline(text)}</th>
    : <td key={text} className="px-2 py-1">{renderInline(text)}</td>;
}

function buildTable(headerCells: string[], rows: string[][]): ReactNode {
  return (
    <div className="overflow-x-auto my-2">
      <table className="w-full text-[11px] border-collapse">
        <thead>
          <tr className="border-b border-[var(--color-outline-variant)]">
            {headerCells.map(c => buildTableCell(c, true))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-[var(--color-outline-variant)]/40">
              {row.map(c => buildTableCell(c, false))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Markdown({ children }: { children: string }) {
  const lines = children.split('\n');
  const blocks: ReactNode[] = [];

  let listType: 'ul' | 'ol' | null = null;
  let listItems: ReactNode[] = [];
  let codeLines: string[] = [];
  let inCode = false;
  let tableHeader: string[] | null = null;
  let tableRows: string[][] = [];
  let blockquoteLines: string[] = [];

  const flush = (node: ReactNode, key: number) => {
    blocks.push(<div key={key} className="my-1 first:mt-0 last:mb-0">{node}</div>);
  };

  let keySeq = 0;

  const flushList = () => {
    if (!listType) return;
    const items = [...listItems];
    const Tag = listType;
    flush(<Tag className="list-inside space-y-0.5 my-1 ml-1">{items}</Tag>, keySeq++);
    listType = null;
    listItems = [];
  };

  const flushCode = () => {
    if (!inCode) return;
    flush(
      <pre className="my-1.5 p-2.5 rounded-lg bg-[var(--color-surface-lowest)] border border-[var(--color-outline-variant)] text-[10px] leading-relaxed overflow-x-auto">
        <code>{codeLines.join('\n')}</code>
      </pre>,
      keySeq++
    );
    inCode = false;
    codeLines = [];
  };

  const flushBlockquote = () => {
    if (!blockquoteLines.length) return;
    flush(
      <blockquote className="my-1 border-l-2 border-[var(--color-secondary-light)] pl-2 text-[var(--color-on-surface-variant)]">
        {renderInline(blockquoteLines.join(' '))}
      </blockquote>,
      keySeq++
    );
    blockquoteLines = [];
  };

  const flushTable = () => {
    if (!tableHeader) return;
    flush(buildTable(tableHeader, tableRows), keySeq++);
    tableHeader = null;
    tableRows = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Code fence
    const fenceMatch = line.match(CODE_BLOCK_RE);
    if (fenceMatch) {
      if (inCode) flushCode();
      else {
        flushList();
        flushBlockquote();
        flushTable();
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(line);
      continue;
    }

    const trimmed = line.trim();

    // Skip empty lines — but first close open containers
    if (!trimmed) {
      flushList();
      flushBlockquote();
      flushTable();
      continue;
    }

    // Horizontal rule
    if (HR_RE.test(line)) {
      flushList();
      flushBlockquote();
      flushTable();
      flush(<hr className="my-2 border-[var(--color-outline-variant)]" />, keySeq++);
      continue;
    }

    // Headings
    const headMatch = line.match(HEADING_RE);
    if (headMatch) {
      flushList();
      flushBlockquote();
      flushTable();
      const level = headMatch[1].length;
      const text = headMatch[2];
      const sizes = ['text-sm font-bold', 'text-[13px] font-bold', 'text-xs font-bold'];
      flush(
        <p className={`${sizes[level - 1]} text-[var(--color-on-surface)] mt-1.5 first:mt-0`}>
          {renderInline(inlineCode(text))}
        </p>,
        keySeq++
      );
      continue;
    }

    // Blockquote
    const quoteMatch = line.match(BLOCKQUOTE_RE);
    if (quoteMatch) {
      flushList();
      flushTable();
      blockquoteLines.push(quoteMatch[1]);
      continue;
    }

    // Table rows
    const tableMatch = line.match(TABLE_ROW_RE);
    const isTableSep = TABLE_SEPARATOR_RE.test(line) && tableHeader !== null;
    if (tableMatch && !isTableSep) {
      flushList();
      flushBlockquote();
      const cells = tableMatch[1].split('|').map(c => c.trim());
      if (!tableHeader) {
        tableHeader = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (isTableSep) {
      continue;
    }

    flushTable();

    // Lists
    const ulMatch = line.match(UNORDERED_RE);
    const olMatch = line.match(ORDERED_RE);
    if (ulMatch || olMatch) {
      const type = olMatch ? 'ol' : 'ul';
      const itemText = (olMatch || ulMatch)![1];
      if (listType !== type) {
        flushList();
        listType = type;
      }
      listItems.push(
        <li key={`${type}${listItems.length}`} className={type === 'ol' ? 'list-decimal' : 'list-disc'}>
          {renderInline(inlineCode(itemText))}
        </li>
      );
      continue;
    }
    flushList();

    // Plain paragraph
    flush(<p className="text-[var(--color-on-surface)]">{renderInline(inlineCode(line))}</p>, keySeq++);
  }

  flushList();
  flushBlockquote();
  flushTable();
  flushCode();

  return <div className="space-y-px">{blocks}</div>;
}