import { ListTree } from "lucide-react";

type TocItem = { id: string; text: string; level: 2 | 3 };

export function extractHeadings(markdown: string): TocItem[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const items: TocItem[] = [];
  let inCode = false;
  let blockKey = 0;

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const match = /^(#{2,3})\s+(.*)$/.exec(trimmed);
    if (match) {
      const level = match[1].length as 2 | 3;
      const text = match[2].replace(/[*`]/g, "").trim();
      const id = `section-${blockKey++}`;
      items.push({ id, text, level });
    }
  }
  return items;
}

export function TableOfContents({ content }: { content: string }) {
  const headings = extractHeadings(content);
  if (headings.length < 2) return null;

  return (
    <nav aria-label="فهرست مطالب" className="glass rounded-[24px] p-5">
      <p className="flex items-center gap-2 text-sm font-bold text-ink">
        <ListTree className="size-4 text-ice" aria-hidden />
        فهرست مطالب
      </p>
      <ul className="mt-3 space-y-1.5">
        {headings.map((item) => (
          <li key={item.id} className={item.level === 3 ? "ps-4" : ""}>
            <a
              href={`#${item.id}`}
              className="block rounded-[10px] px-2 py-1.5 text-[13px] leading-6 text-ink-muted transition-colors hover:bg-[var(--surface-2)] hover:text-ink"
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
