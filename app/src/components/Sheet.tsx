import { useEffect, useRef, type ReactNode } from 'react';
import { useNav } from '../state/nav';
import { IconButton } from './ui';

export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const { close } = useNav();
  const panel = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, []);

  const trap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return;
    const items = panel.current.querySelectorAll<HTMLElement>('button, input, textarea, select, [tabindex="0"]');
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
  };

  return (
    <div className="sheet">
      <div className="sheet__scrim" onClick={close} />
      <div className="sheet__panel" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} onKeyDown={trap}>
        <div
          className="sheet__grab"
          onPointerDown={(e) => { start.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (start.current !== null && panel.current) panel.current.style.translate = `0 ${Math.max(0, e.clientY - start.current)}px`; }}
          onPointerUp={(e) => {
            const moved = start.current === null ? 0 : e.clientY - start.current;
            start.current = null;
            if (moved > 90) close();
            else if (panel.current) panel.current.style.translate = '';
          }}
        />
        <header className="sheet__head">
          <h2>{title}</h2>
          <IconButton icon="close" label="Close" onClick={close} />
        </header>
        <div className="sheet__body scroll">{children}</div>
      </div>
    </div>
  );
}

export function Confirm({ title, body, yes, keep = 'Keep it', onYes, onNo }: { title: string; body: string; yes: string; keep?: string; onYes: () => void; onNo: () => void }) {
  const no = useRef<HTMLButtonElement>(null);
  useEffect(() => no.current?.focus(), []);
  return (
    <div className="confirm" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onNo(); } }}>
      <div className="confirm__box" role="alertdialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        <p>{body}</p>
        <div className="confirm__actions">
          <button ref={no} type="button" className="btn btn--quiet" onClick={onNo}>{keep}</button>
          <button type="button" className="btn btn--danger" onClick={onYes}>{yes}</button>
        </div>
      </div>
    </div>
  );
}
