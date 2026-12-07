import type { Activity, AppData, Settings } from './types';

export const TRIGGERS = ['Bored', 'Tired', 'Long study stretch', 'Alone', 'Notification', 'Stressed'];

export const DEFAULT_STRATEGIES = [
  'Wait five minutes',
  'Take a short walk',
  'Back to the task',
  'Phone out of reach',
  'Three slow breaths',
];

export const ACTIVITY_PRESETS: Omit<Activity, 'paused'>[] = [
  { id: 'phone', name: 'Phone checking', category: 'Digital', description: 'Picking it up for no particular reason.', goal: 'Keep study hours phone-free', schedule: { days: [true, true, true, true, true, false, false], from: '08:30', to: '21:30' } },
  { id: 'social', name: 'Social media', category: 'Digital', description: 'Opening feeds on reflex.', goal: 'Open it on purpose, not by habit' },
  { id: 'youtube', name: 'YouTube while studying', category: 'Study', description: '“One video” in the middle of work.', goal: 'Finish the block before watching' },
  { id: 'snacks', name: 'Late-night snacking', category: 'Health', description: 'Eating after ten when I’m not hungry.', goal: 'Water first, then decide', schedule: { days: [true, true, true, true, true, true, true], from: '22:00', to: '00:00' } },
  { id: 'later', name: 'Putting it off', category: 'Work', description: 'Delaying the task I know matters.', goal: 'Start for just five minutes' },
  { id: 'shopping', name: 'Impulse buying', category: 'Money', description: 'Buying something I didn’t plan to.', goal: 'Wait a night before paying' },
];

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto', sound: true, haptics: true, textSize: 'standard',
  eveningReminder: false, eveningTime: '21:30', weeklyReview: false, sessionNudge: false,
  quickNotification: false, soundByKind: {}, soundVolume: 0.5, quietFrom: '22:30', quietTo: '07:30',
};

export function blankData(name = '', activityIds: string[] = [], strategies = DEFAULT_STRATEGIES): AppData {
  const activities = ACTIVITY_PRESETS.filter((a) => activityIds.includes(a.id)).map((a) => ({ ...a, paused: false }));
  return {
    onboarded: false, name, activities, strategies: [...strategies], events: [], sessions: [], journal: [], rewards: [], reflections: [], checkins: [], plans: [], journeySeen: {},
    settings: { ...DEFAULT_SETTINGS }, selectedActivityId: activities[0]?.id ?? '',
  };
}
