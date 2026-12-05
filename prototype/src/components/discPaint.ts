import { TEMPER, intensityColor } from '../lib/temper';
import type { UrgeEvent } from '../state/types';

export interface Ring { color: string; weight: number; slip: boolean }

export const ringsFrom = (events: UrgeEvent[]): Ring[] =>
  events.map((e) => ({
    color: e.resisted ? intensityColor(e.intensity) : TEMPER.slip,
    weight: e.resisted ? 0.85 + (e.intensity ?? 1) * 0.15 : 0.5,
    slip: !e.resisted,
  }));

export interface Steel { core1: string; core2: string; raw1: string; raw2: string }

let grain: HTMLCanvasElement | null = null;

/** Fine lathe marks, drawn once and reused: what makes the surface read as metal. */
function latheMarks() {
  if (grain) return grain;
  const size = 900;
  grain = document.createElement('canvas');
  grain.width = grain.height = size;
  const g = grain.getContext('2d')!;
  let seed = 41;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const r = Math.sqrt(rand()) * (size / 2);
    const start = rand() * Math.PI * 2;
    g.beginPath();
    g.arc(size / 2, size / 2, r, start, start + 0.15 + rand() * 1.7);
    g.strokeStyle = rand() > 0.5 ? `rgba(255,255,255,${0.04 + rand() * 0.13})` : `rgba(8,28,38,${0.02 + rand() * 0.09})`;
    g.lineWidth = 0.5 + rand() * 1.3;
    g.stroke();
  }
  return grain;
}

const circle = (g: CanvasRenderingContext2D, c: number, r: number) => { g.beginPath(); g.arc(c, c, Math.max(0, r), 0, Math.PI * 2); };

/**
 * Rings accumulate outward from a polished core; unfilled steel is room still left in the day.
 * `grow` (0..1) animates the newest ring.
 */
export function paintDisc(g: CanvasRenderingContext2D, size: number, rings: Ring[], core: number, steel: Steel, grow: number) {
  const c = size / 2;
  const R = c - 1;
  const r0 = R * core;
  const rim = R * 0.955;
  g.clearRect(0, 0, size, size);
  g.save();
  circle(g, c, R);
  g.clip();

  const raw = g.createRadialGradient(c, c, r0, c, c, R);
  raw.addColorStop(0, steel.raw1);
  raw.addColorStop(1, steel.raw2);
  g.fillStyle = raw;
  g.fillRect(0, 0, size, size);

  const total = rings.reduce((s, r, i) => s + r.weight * (i === rings.length - 1 ? grow : 1), 0);
  const unit = total ? Math.min(R * 0.068, (rim - r0) / total) : 0;
  let edge = r0;
  const bands = rings.map((ring, i) => {
    const from = edge;
    edge += unit * ring.weight * (i === rings.length - 1 ? grow : 1);
    return { ...ring, from, to: edge };
  });

  if (bands.length) {
    // One continuous radial gradient, so neighbouring colours bleed like real heat tint.
    const heat = g.createRadialGradient(c, c, r0, c, c, edge);
    const span = edge - r0 || 1;
    const stop = (r: number, color: string) => heat.addColorStop(Math.min(1, Math.max(0, (r - r0) / span)), color);
    bands.forEach((b) => {
      const t = b.to - b.from;
      stop(b.from + t * 0.3, b.color);
      stop(b.to - t * 0.3, b.color);
    });
    circle(g, c, edge);
    g.fillStyle = heat;
    g.fill();

    const fine = bands.length > 40;
    bands.forEach((b) => {
      const t = b.to - b.from;
      circle(g, c, b.to);
      g.lineWidth = fine ? 0.7 : Math.max(1, size / 420);
      g.strokeStyle = fine ? 'rgba(255,255,255,.38)' : 'rgba(255,255,255,.55)';
      g.stroke();
      if (!fine) {
        circle(g, c, b.to + g.lineWidth);
        g.strokeStyle = 'rgba(10,32,44,.2)';
        g.stroke();
      }
      if (b.slip && t > 1) {
        g.setLineDash([size / 90, size / 70]);
        circle(g, c, b.from + t / 2);
        g.lineWidth = Math.max(1, t * 0.3);
        g.strokeStyle = 'rgba(255,255,255,.65)';
        g.stroke();
        g.setLineDash([]);
      }
    });

    const newest = bands[bands.length - 1];
    if (grow < 1) {
      circle(g, c, (newest.from + newest.to) / 2);
      g.lineWidth = Math.max(2, newest.to - newest.from) + (1 - grow) * R * 0.025;
      g.strokeStyle = `rgba(255,252,236,${(1 - grow) * 0.95})`;
      g.stroke();
    }
  }

  g.drawImage(latheMarks(), 0, 0, size, size);

  if (core > 0.2) {
    const polish = g.createRadialGradient(c - r0 * 0.35, c - r0 * 0.45, 0, c, c, r0);
    polish.addColorStop(0, steel.core1);
    polish.addColorStop(1, steel.core2);
    circle(g, c, r0);
    g.fillStyle = polish;
    g.fill();
    circle(g, c, r0);
    g.lineWidth = size / 220;
    g.strokeStyle = 'rgba(255,255,255,.6)';
    g.stroke();
  }

  const bevel = g.createLinearGradient(0, 0, size, size);
  bevel.addColorStop(0, 'rgba(255,255,255,.85)');
  bevel.addColorStop(0.5, 'rgba(255,255,255,.08)');
  bevel.addColorStop(1, 'rgba(5,24,34,.45)');
  circle(g, c, R - size / 200);
  g.lineWidth = size / 100;
  g.strokeStyle = bevel;
  g.stroke();
  g.restore();
}
