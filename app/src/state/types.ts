export type Intensity = 1 | 2 | 3 | 4;

export interface UrgeEvent {
  id: string;
  activityId: string;
  at: number;
  resisted: boolean;
  intensity?: Intensity;
  note?: string;
  triggers: string[];
  strategy?: string;
  sessionId?: string;
  addedLater?: boolean;
}

export type Category = 'Digital' | 'Study' | 'Work' | 'Health' | 'Money' | 'Other';

export interface Schedule {
  days: boolean[]; // Monday first
  from: string;
  to: string;
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  category: Category;
  goal: string;
  schedule?: Schedule;
  reward?: { title: string; at: number };
  paused: boolean;
  deleted?: boolean; // hidden, but its records stay
}

export type SessionKind = 'Studying' | 'Working' | 'Reading' | 'Exercising' | 'Winding down';

export interface Session {
  id: string;
  kind: SessionKind;
  activityId: string;
  startedAt: number;
  endedAt?: number;
  plannedMin?: number;
  pausedMs: number;
  pausedAt?: number;
  note?: string;
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export interface JournalEntry {
  id: string;
  at: number;
  mood?: Mood;
  doing: string;
  trigger: string;
  helped: string;
  hard: string;
  free: string;
}

export interface Reward {
  id: string;
  title: string;
  target: number; // resisted urges
  claimedAt?: number;
}

export interface Settings {
  theme: 'auto' | 'day' | 'night';
  sound: boolean;
  haptics: boolean;
  textSize: 'standard' | 'large';
  eveningReminder: boolean;
  eveningTime: string;
  weeklyReview: boolean;
  sessionNudge: boolean;
  quickNotification: boolean; // record buttons that stay in the notification shade
  quietFrom: string;
  quietTo: string;
}

export interface AppData {
  onboarded: boolean;
  name: string;
  activities: Activity[];
  events: UrgeEvent[];
  sessions: Session[];
  journal: JournalEntry[];
  rewards: Reward[];
  strategies: string[];
  settings: Settings;
  selectedActivityId: string;
  reflections: { at: number; text: string }[];
}
