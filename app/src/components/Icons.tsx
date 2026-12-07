const PATHS = {
  today: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M12 11.2v1.6',
  activities: 'M5 7.5h.01M5 12h.01M5 16.5h.01M9.5 7.5H20M9.5 12H17M9.5 16.5H19',
  sessions: 'M12 6.5v6l3.6 2.2M12 3.5a9 9 0 1 1-8.2 5.3M3.5 4.5v4.6h4.6',
  journal: 'M12 6.5C10 5 7.4 4.6 4 5v13c3.4-.4 6 0 8 1.5 2-1.5 4.6-1.9 8-1.5V5c-3.4-.4-6 0-8 1.5Zm0 0v13',
  insights: 'M3.5 17c2.2 0 2.6-9 5.2-9s2.8 6 5.1 6 2.5-9 6.7-9M3.5 20.5h17',
  settings: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 4.8v4.4M9 14.8v4.4',
  back: 'M14.5 5.5 8 12l6.5 6.5',
  next: 'm9.5 5.5 6.5 6.5-6.5 6.5',
  close: 'm6.5 6.5 11 11m0-11-11 11',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  undo: 'M8.5 5.5 4.5 9.5l4 4M5 9.5h9a5 5 0 0 1 0 10h-3',
  pause: 'M9 6v12M15 6v12',
  play: 'M8 5.5v13l10.5-6.5Z',
  edit: 'M5 19h4L19.5 8.5l-4-4L5 15v4Zm8-12 4 4',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5',
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5ZM10 20.5h4',
  lock: 'M6.5 10.5h11v9h-11zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14v2',
  download: 'M12 4.5v10m-4-4 4 4 4-4M5 19.5h14',
  wave: 'M3 14c2.5 0 3-6 6-6s3.5 8 6 8 3.5-4 6-4',
  gift: 'M4.5 10h15v9.5h-15zM3.5 7h17v3h-17zM12 7v12.5M12 7C9 7 7.5 3.5 9.5 3.5S12 7 12 7s.5-3.5 2.5-3.5S15 7 12 7',
  moon: 'M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9Z',
  phone: 'M7.5 3.5h9v17h-9zM11 17.5h2',
  leaf: 'M5 19c0-9 5-13.500 14-14 0 9-5 14-12 12.5M5 19.5c2-4.5 5-7.5 8.5-9',
  sound: 'M5 9.5v5h3.5L13 18.500v-13L8.500 9.500H5Zm10.500.5a3.500 3.500 0 0 1 0 4M17.800 7.200a7 7 0 0 1 0 9.600',
  clock: 'M12 3.5a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17M12 7.500V12l3 2',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
