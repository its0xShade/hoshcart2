import type { ReactNode } from "react";

export function Latin({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={`inline-block whitespace-nowrap align-baseline ${className}`}>
      {children}
    </bdi>
  );
}

const LATIN_RUN = /([A-Za-z0-9][A-Za-z0-9]*(?:[ .+&'/-]+[A-Za-z0-9]+)*)/g;

export function BiDiText({ text }: { text: string }) {
  const parts = text.split(LATIN_RUN);
  return (
    <>
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <bdi key={index} dir="ltr" className="inline-block whitespace-nowrap align-baseline">
            {part}
          </bdi>
        ) : (
          part
        ),
      )}
    </>
  );
}
