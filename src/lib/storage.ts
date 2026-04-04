/**
 * localStorage wrapper for leaderboard, achievements, and stats persistence.
 * All data keyed under "shake-to-unmute" namespace.
 */

const STORAGE_KEY = "shake-to-unmute-data";

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number | null;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  /** Whether the challenge is currently active */
  active: boolean;
  /** Progress toward goal (0-100) */
  progress: number;
  /** Whether this challenge has been completed */
  completed: boolean;
  /** Timestamp of completion */
  completedAt: number | null;
}

export interface ShakeStats {
  totalShakes: number;
  peakIntensity: number;
  maxVolume: number;
  longestStreakMs: number;
  sessionsPlayed: number;
  /* Global counter simulation — persisted locally, incremented on load */
  globalDevicesShaken: number;
}

export interface AppData {
  stats: ShakeStats;
  achievements: Achievement[];
  challenges: Challenge[];
}

/* Default achievement definitions */
export const ACHIEVEMENT_DEFS: Omit<Achievement, "unlockedAt">[] = [
  { id: "first-shake", name: "First Shake", description: "Shake your device for the first time", icon: "👶" },
  { id: "arm-day", name: "Arm Day", description: "Reach 100 total shakes", icon: "💪" },
  { id: "earthquake", name: "Earthquake", description: "Hit max shake intensity", icon: "🌋" },
  { id: "dj-mode", name: "DJ Mode", description: "Hold 100% volume for 5 seconds", icon: "🎧" },
  { id: "marathon", name: "Marathon Shaker", description: "Maintain volume for 60 seconds", icon: "🏃" },
  { id: "thousand", name: "Workers Comp", description: "Reach 1000 total shakes", icon: "📋" },
  { id: "half-century", name: "Half Century", description: "Reach 50% volume", icon: "⚖️" },
  { id: "loud-neighbor", name: "Loud Neighbor", description: "Reach 90% volume", icon: "🔊" },
  { id: "persistent", name: "Persistent", description: "Play 10 sessions", icon: "🔁" },
  { id: "five-k", name: "5K Shaker", description: "Reach 5000 total shakes", icon: "🏅" },
];

/* Default challenge definitions */
export const CHALLENGE_DEFS: Omit<Challenge, "active" | "progress" | "completed" | "completedAt">[] = [
  { id: "hold-50", name: "Steady Hand", description: "Hold at 50% (+-5) for 10 seconds" },
  { id: "speed-max", name: "Speed Demon", description: "Reach max volume in under 5 seconds" },
  { id: "above-80", name: "Noise Complaint", description: "Maintain volume above 80% for 15 seconds" },
  { id: "yo-yo", name: "Yo-Yo Master", description: "Go from 0 to 100 and back to 0 in 20 seconds" },
];

function getDefaultData(): AppData {
  return {
    stats: {
      totalShakes: 0,
      peakIntensity: 0,
      maxVolume: 0,
      longestStreakMs: 0,
      sessionsPlayed: 0,
      globalDevicesShaken: 42069 + Math.floor(Math.random() * 10000),
    },
    achievements: ACHIEVEMENT_DEFS.map((a) => ({ ...a, unlockedAt: null })),
    challenges: CHALLENGE_DEFS.map((c) => ({
      ...c,
      active: false,
      progress: 0,
      completed: false,
      completedAt: null,
    })),
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const data = getDefaultData();
      /* Count this as a new session */
      data.stats.sessionsPlayed = 1;
      saveData(data);
      return data;
    }
    const parsed: AppData = JSON.parse(raw);

    /* Ensure new achievements/challenges are added on schema updates */
    for (const def of ACHIEVEMENT_DEFS) {
      if (!parsed.achievements.find((a) => a.id === def.id)) {
        parsed.achievements.push({ ...def, unlockedAt: null });
      }
    }
    for (const def of CHALLENGE_DEFS) {
      if (!parsed.challenges.find((c) => c.id === def.id)) {
        parsed.challenges.push({
          ...def,
          active: false,
          progress: 0,
          completed: false,
          completedAt: null,
        });
      }
    }

    /* Increment session count */
    parsed.stats.sessionsPlayed = (parsed.stats.sessionsPlayed || 0) + 1;
    /* Simulate global counter growth */
    parsed.stats.globalDevicesShaken = (parsed.stats.globalDevicesShaken || 42069) + Math.floor(Math.random() * 50) + 1;
    saveData(parsed);
    return parsed;
  } catch {
    return getDefaultData();
  }
}

export function saveData(data: AppData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* Storage full or unavailable — silently fail */
  }
}
