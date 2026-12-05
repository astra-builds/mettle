import { useEffect, useLayoutEffect, useRef } from 'react';
import { paintDisc, type Ring } from './discPaint';
import { useStore } from '../state/store';

interface Props {
  rings: Ring[];
  /** Radius of the polished centre, as a fraction of the disc. */
  core?: number;
  /** Large discs catch the light; thumbnails stay still. */
  lustre?: boolean;
  label?: string;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Disc({ rings, core = 0.44, lustre = false, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const previous = useRef(rings.length);
  const theme = useStore().data.settings.theme;
  const signature = rings.map((r) => r.color + r.weight).join();

  const latest = useRef({ rings, core });
  latest.current = { rings, core };
  const grow = useRef(1);

  const draw = () => {
    const el = canvas.current;
    if (!el || !el.clientWidth) return;
    const size = Math.round(el.clientWidth * Math.min(2.5, window.devicePixelRatio || 1));
    if (el.width !== size) el.width = el.height = size;
    const css = getComputedStyle(el);
    const v = (name: string) => css.getPropertyValue(name).trim();
    paintDisc(el.getContext('2d')!, size, latest.current.rings, latest.current.core,
      { core1: v('--core-1'), core2: v('--core-2'), raw1: v('--raw-1'), raw2: v('--raw-2') }, grow.current);
  };

  useLayoutEffect(() => {
    const added = latest.current.rings.length > previous.current;
    previous.current = latest.current.rings.length;
    if (!added || reduced()) { grow.current = 1; draw(); return; }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1100);
      grow.current = 1 - Math.pow(1 - t, 3);
      draw();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    grow.current = 0.001;
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [signature, core]);

  useEffect(() => {
    // Theme variables resolve after paint, and layout size may change with the frame.
    const frame = requestAnimationFrame(draw);
    const observer = new ResizeObserver(draw);
    if (canvas.current) observer.observe(canvas.current);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [theme]);

  return (
    <span className={`disc${lustre ? ' disc--lustre' : ''}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <canvas ref={canvas} />
      {lustre && <span className="disc__sheen" />}
    </span>
  );
}
