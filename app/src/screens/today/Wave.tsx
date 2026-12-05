import { useEffect, useRef } from 'react';

/** The shape of an urge: it climbs, crests and falls whether or not you act. */
const swell = (x: number) => 0.12 + 0.88 * Math.pow(Math.sin(Math.PI * Math.pow(x, 0.82)), 1.6) * (1 - x * 0.12);

export function Wave({ progress }: { progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const p = useRef(progress);
  p.current = progress;

  useEffect(() => {
    const el = ref.current!;
    const g = el.getContext('2d')!;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const draw = (now: number) => {
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (el.width !== Math.round(w * ratio)) { el.width = Math.round(w * ratio); el.height = Math.round(h * ratio); }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, w, h);
      const t = still ? 0 : now / 1000;
      const top = (x: number) => h - 30 - swell(x) * (h - 70);
      const layers = [
        { color: 'rgba(131,86,132,.34)', lift: -16, speed: 0.55, len: 2.1 },
        { color: 'rgba(60,90,152,.6)', lift: 0, speed: -0.75, len: 2.9 },
        { color: 'rgba(127,173,196,.28)', lift: 20, speed: 1.0, len: 3.7 },
      ];
      layers.forEach((l) => {
        g.beginPath();
        g.moveTo(0, h);
        for (let px = 0; px <= w; px += 4) {
          const x = px / w;
          g.lineTo(px, top(x) + l.lift + Math.sin(x * Math.PI * 2 * l.len + t * l.speed * 2) * 5);
        }
        g.lineTo(w, h);
        g.fillStyle = l.color;
        g.fill();
      });
      g.beginPath();
      for (let px = 0; px <= w; px += 4) g.lineTo(px, top(px / w) - 20);
      g.setLineDash([2, 7]);
      g.strokeStyle = 'rgba(236,244,242,.5)';
      g.lineWidth = 1.5;
      g.stroke();
      g.setLineDash([]);
      const x = Math.min(0.97, Math.max(0.03, p.current));
      const y = top(x) - 20 + (still ? 0 : Math.sin(t * 2) * 2.5);
      g.beginPath();
      g.arc(x * w, y, 16, 0, Math.PI * 2);
      g.fillStyle = 'rgba(223,192,108,.22)';
      g.fill();
      g.beginPath();
      g.arc(x * w, y, 7, 0, Math.PI * 2);
      g.fillStyle = '#ecd28a';
      g.fill();
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} className="ride__wave" role="img" aria-label={`The urge curve. You are ${Math.round(progress * 100)} percent of the way through.`} />;
}
