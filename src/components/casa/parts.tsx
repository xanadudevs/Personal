"use client";

import type { ReactNode } from "react";

export function Head({ title, onOpen, extra }: { title: string; onOpen?: () => void; extra?: ReactNode }) {
  return (
    <header className="w-head">
      {onOpen ? (
        <button className="w-title" onClick={onOpen}>
          {title}
          <svg viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" /></svg>
        </button>
      ) : (
        <h2 className="w-title">{title}</h2>
      )}
      {extra}
    </header>
  );
}
export const Plus = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button className="plus" onClick={onClick} aria-label={label}><svg viewBox="0 0 14 14"><path d="M7 1v12M1 7h12" /></svg></button>
);
