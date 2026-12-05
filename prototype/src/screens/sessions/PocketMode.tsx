import { useEffect, useRef, useState } from 'react';

/** Almost nothing to look at: tap to record, hold to wake. Built for the phone-checking problem. */
export function PocketMode({ count, onTap, onWake }: { count: number; onTap: () => void; onWake: () => void }) {
  const hold = useRef<number>(0);
  const held = useRef(false);
  const [flash, setFlash] = useState(0);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => { button.current?.focus(); return () => window.clearTimeout(hold.current); }, []);

  const tap = () => { setFlash((f) => f + 1); onTap(); };

  return (
    <div className="pocket">
      {flash > 0 && <span key={flash} className="pocket__flash" />}
      <button
        ref={button}
        type="button"
        className="pocket__surface"
        aria-label={`Pocket mode. ${count} resisted. Press to record one. Press Escape to wake.`}
        onPointerDown={() => { held.current = false; hold.current = window.setTimeout(() => { held.current = true; onWake(); }, 750); }}
        onPointerUp={() => { window.clearTimeout(hold.current); if (!held.current) tap(); }}
        onPointerLeave={() => window.clearTimeout(hold.current)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { e.stopPropagation(); onWake(); }
          if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(); }
        }}
      >
        <b>{count}</b>
        <span>Tap anywhere when you let one pass.<br />Then put the phone down.</span>
        <small>Hold to wake</small>
      </button>
    </div>
  );
}
