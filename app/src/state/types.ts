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
  /** Urges a day that would feel natural, in the person's own terms. Sets what Equilibrium means for this habit. */
  naturalPerDay?: number;
  /** Let to rest: no longer tracked day to day, with its record and its stage kept. */
  settledAt?: number;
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

export type SoundId = 'rain' | 'tide' | 'wind' | 'room' | 'tone';

export type JourneyStage = 'forging' | 'refinement' | 'equilibrium';

/** A day the person accounted for without recording an urge. */
export interface Checkin { day: number; kind: 'quiet' | 'unrecorded' }

/** A stretch of time set aside in advance. Never a task: it only ever becomes a session. */
export interface PlannedBlock {
  id: string;
  kind: SessionKind;
  activityId: string;
  time: string; // HH:MM
  minutes: number;
  days: boolean[]; // Monday first; all false with onDate set means just once
  onDate?: number;
  strategy?: string; // "When it pulls, I will…"
  nudge: boolean;
}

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
  soundByKind: Partial<Record<SessionKind, SoundId>>; // absent means silence
  soundVolume: number; // 0 to 1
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
  checkins: Checkin[];
  plans: PlannedBlock[];
  /** The furthest stage already acknowledged for each activity, so a stage is celebrated once. */
  journeySeen: Record<string, JourneyStage>;
}
