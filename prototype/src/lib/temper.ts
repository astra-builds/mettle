import type { Intensity } from '../state/types';

/** Oxide colours steel takes as it is tempered. Here they encode how strong an urge was. */
export const TEMPER = {
  unrated: '#cdbf8f',
  straw: '#dfc06c',
  bronze: '#bd7c45',
  plum: '#835684',
  peacock: '#3c5a98',
  ice: '#7fadc4',
  slip: '#97a4a8',
} as const;

export const INTENSITY: Record<Intensity, { label: string; color: string }> = {
  1: { label: 'Mild', color: TEMPER.straw },
  2: { label: 'Moderate', color: TEMPER.bronze },
  3: { label: 'Strong', color: TEMPER.plum },
  4: { label: 'Very strong', color: TEMPER.peacock },
};

export const intensityColor = (i?: Intensity) => (i ? INTENSITY[i].color : TEMPER.unrated);
export const intensityLabel = (i?: Intensity) => (i ? INTENSITY[i].label : 'Not rated');
export const POINTS = (i?: Intensity) => (i === 4 ? 30 : i === 3 ? 20 : i === 2 ? 15 : 10);
