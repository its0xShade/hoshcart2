import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

function safeHref(raw: string): string | null {
  const href = raw.trim();
  if (href.startsWith("/") || href.startsWith("#")) return href;
  if (/^https?:\/\//i.test(href) || /^mailto:/i.test(href)) return href;
  return null;
}

const INLINE_PATTERN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\n]+\*)/g;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = new RegExp(INLINE_PATTERN.source, "g");
  let lastIndex = 0;
  let index = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) nodes.push(text.slice(lastIndex, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${index++}`;
    if (token.startsWith("**")) {
      nodes.push(
        <strong key={key} className="font-bold text-ink">
          {renderInline(token.slice(2, -2), key)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="ltr-isolate rounded-[6px] bg-[var(--code-bg)] px-1.5 py-0.5 font-mono text-[0.85em] text-ink"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      const label = linkMatch?.[1] ?? token;
      const href = linkMatch ? safeHref(linkMatch[2]) : null;
      if (href && href.startsWith("/")) {
        nodes.push(
          <Link
            key={key}
            href={href}
            className="cursor-pointer font-medium text-ice underline decoration-ice/30 underline-offset-4 transition-colors hover:decoration-ice"
          >
            {renderInline(label, key)}
          </Link>,
        );
      } else if (href) {
        nodes.push(
          <a
            key={key}
            href={href}
            target={href.startsWith("#") ? undefined : "_blank"}
            rel={href.startsWith("#") ? undefined : "noopener noreferrer"}
            className="cursor-pointer font-medium text-ice underline decoration-ice/30 underline-offset-4 transition-colors hover:decoration-ice"
          >
            {renderInline(label, key)}
          </a>,
        );
      } else {
        nodes.push(label);
      }
    } else {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), key)}
        </em>,
      );
    }
    lastIndex = match.index + token.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function isTableSeparator(line: string | undefined): boolean {
  if (!line) return false;
  return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && line.includes("-");
}

function isBlockStart(line: string, next: string | undefined): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("```")) return true;
  if (/^#{1,4}\s+/.test(trimmed)) return true;
  if (/^(-{3,}|\*{3,})$/.test(trimmed)) return true;
  if (trimmed.startsWith(">")) return true;
  if (/^[-*]\s+/.test(trimmed)) return true;
  if (/^\d+\.\s+/.test(trimmed)) return true;
  if (trimmed.startsWith("|") && isTableSeparator(next)) return true;
  return false;
}

function splitRow(row: string): string[] {
  return row
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function Markdown({ content }: { content: string }) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;
  let sectionIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre
          key={key++}
          className="ltr-isolate my-6 overflow-x-auto rounded-[18px] bg-[var(--code-bg)] p-4 text-left font-mono text-[13px] leading-6 text-ink"
        >
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const k = key++;
      if (level <= 2) {
        const id = level === 2 ? `section-${sectionIdx++}` : undefined;
        blocks.push(
          <h2 key={k} id={id} className="mt-12 mb-4 scroll-mt-28 text-[length:var(--text-section)] font-bold text-ink">
            {renderInline(text, `h${k}`)}
          </h2>,
        );
      } else if (level === 3) {
        const id = `section-${sectionIdx++}`;
        blocks.push(
          <h3 key={k} id={id} className="mt-8 mb-3 scroll-mt-28 text-[length:var(--text-title)] font-bold text-ink">
            {renderInline(text, `h${k}`)}
          </h3>,
        );
      } else {
        blocks.push(
          <h4 key={k} className="mt-6 mb-2 text-lg font-bold text-ink">
            {renderInline(text, `h${k}`)}
          </h4>,
        );
      }
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key++} className="my-8 border-[var(--separator)]" />);
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quote.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const k = key++;
      blocks.push(
        <blockquote
          key={k}
          className="my-6 rounded-[18px] border-s-4 border-ice bg-[var(--surface-2)] px-5 py-4 text-[15px] leading-9 text-ink-muted"
        >
          {renderInline(quote.join(" "), `q${k}`)}
        </blockquote>,
      );
      continue;
    }

    if (trimmed.startsWith("|") && isTableSeparator(lines[i + 1])) {
      const header = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const k = key++;
      blocks.push(
        <div key={k} className="glass my-6 overflow-x-auto rounded-[20px]">
          <table className="w-full min-w-[420px] text-right text-[15px]">
            <thead className="border-b border-[var(--separator)] bg-[var(--surface-2)] text-sm text-ink-muted">
              <tr>
                {header.map((cell, ci) => (
                  <th key={ci} className="px-4 py-3 font-medium">
                    {renderInline(cell, `th${k}-${ci}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--separator)]">
              {rows.map((row, ri) => (
                <tr key={ri} className="transition-colors hover:bg-[var(--surface-2)]">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-4 py-3 leading-7 text-ink">
                      {renderInline(cell, `td${k}-${ri}-${ci}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      const k = key++;
      const isTask = items.some((item) => /^\[[ xX]\]\s+/.test(item));
      if (isTask) {
        blocks.push(
          <ul key={k} className="my-5 space-y-3">
            {items.map((item, idx) => {
              const task = /^\[([ xX])\]\s+(.*)$/.exec(item);
              const checked = task ? task[1].toLowerCase() === "x" : false;
              return (
                <li key={idx} className="flex items-start gap-3 text-[15px] leading-8 text-ink-muted">
                  <span
                    aria-hidden
                    className={`mt-1.5 grid size-4 shrink-0 place-items-center rounded-[6px] border ${
                      checked ? "border-mint/50 bg-mint/15 text-mint" : "border-[var(--separator-strong)] bg-[var(--surface-2)]"
                    }`}
                  >
                    {checked ? <Check className="size-3" strokeWidth={3} /> : null}
                  </span>
                  <span>{renderInline(task ? task[2] : item, `t${k}-${idx}`)}</span>
                </li>
              );
            })}
          </ul>,
        );
      } else {
        blocks.push(
          <ul key={k} className="my-5 list-disc space-y-2 ps-5 text-[15px] leading-8 text-ink-muted marker:text-ice">
            {items.map((item, idx) => (
              <li key={idx}>{renderInline(item, `u${k}-${idx}`)}</li>
            ))}
          </ul>,
        );
      }
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      const k = key++;
      blocks.push(
        <ol
          key={k}
          className="my-5 list-decimal space-y-2 ps-5 text-[15px] leading-8 text-ink-muted marker:font-semibold marker:text-ice"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `o${k}-${idx}`)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i], lines[i + 1])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    if (paragraph.length > 0) {
      const k = key++;
      blocks.push(
        <p key={k} className="my-5 text-[15px] leading-9 text-ink-muted">
          {renderInline(paragraph.join(" "), `p${k}`)}
        </p>,
      );
    } else {
      i++;
    }
  }

  return <div className="markdown-body">{blocks}</div>;
}
