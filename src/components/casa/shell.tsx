"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function Shell({ title, wide, onClose, children, actions }: { title: string; wide?: boolean; onClose: () => void; children: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sheet ${wide ? "wide" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-in">
        <header>
          <h2>{title}</h2>
          {actions}
          <button className="btn" onClick={onClose}>Fechar</button>
        </header>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
