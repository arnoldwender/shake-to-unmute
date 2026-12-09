/**
 * localStorage wrapper for leaderboard, achievements, and stats persistence.
 * Strictly read-only on load: data is written only after explicit user interaction.
 */

export const STORAGE_KEY = "shake-to-unmute-data";
const DEFAULT_DEVICES_SHAKEN = 42069;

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
  globalDevicesShaken: number;
}

export interface AppData {
  stats: ShakeStats;
  achievements: Achievement[];
  challenges: Challenge[];
}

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

export const CHALLENGE_DEFS: Omit<Challenge, "active" | "progress" | "completed" | "completedAt">[] = [
  { id: "hold-50", name: "Steady Hand", description: "Hold at 50% (+-5) for 10 seconds" },
  { id: "speed-max", name: "Speed Demon", description: "Reach max volume in under 5 seconds" },
  { id: "above-80", name: "Noise Complaint", description: "Maintain volume above 80% for 15 seconds" },
  { id: "yo-yo", name: "Yo-Yo Master", description: "Go from 0 to 100 and back to 0 in 20 seconds" },
];

function safeNum(val: unknown, fallback = 0): number {
  return typeof val === "number" && Number.isFinite(val) && val >= 0 ? val : fallback;
}

export function getDefaultData(): AppData {
  return {
    stats: {
      totalShakes: 0,
      peakIntensity: 0,
      maxVolume: 0,
      longestStreakMs: 0,
      sessionsPlayed: 0,
      globalDevicesShaken: DEFAULT_DEVICES_SHAKEN,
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

export function normalizeAppData(rawInput: unknown): AppData {
  const defaults = getDefaultData();
  if (!rawInput || typeof rawInput !== "object" || Array.isArray(rawInput)) {
    return defaults;
  }

  const candidate = rawInput as Record<string, unknown>;
  const rawStats =
    candidate.stats && typeof candidate.stats === "object" && !Array.isArray(candidate.stats)
      ? (candidate.stats as Record<string, unknown>)
      : {};

  const rawAchievements = Array.isArray(candidate.achievements) ? candidate.achievements : [];
  const rawChallenges = Array.isArray(candidate.challenges) ? candidate.challenges : [];

  const achievements: Achievement[] = ACHIEVEMENT_DEFS.map((def) => {
    const match = rawAchievements.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && (item as Record<string, unknown>).id === def.id
    );
    const unlockedAt =
      match && typeof match.unlockedAt === "number" && Number.isFinite(match.unlockedAt)
        ? match.unlockedAt
        : null;
    return { ...def, unlockedAt };
  });

  const challenges: Challenge[] = CHALLENGE_DEFS.map((def) => {
    const match = rawChallenges.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && (item as Record<string, unknown>).id === def.id
    );
    const completedAt =
      match && typeof match.completedAt === "number" && Number.isFinite(match.completedAt)
        ? match.completedAt
        : null;
    return {
      ...def,
      active: Boolean(match?.active),
      progress: safeNum(match?.progress, 0),
      completed: Boolean(match?.completed),
      completedAt,
    };
  });

  return {
    stats: {
      totalShakes: safeNum(rawStats.totalShakes, 0),
      peakIntensity: safeNum(rawStats.peakIntensity, 0),
      maxVolume: safeNum(rawStats.maxVolume, 0),
      longestStreakMs: safeNum(rawStats.longestStreakMs, 0),
      sessionsPlayed: safeNum(rawStats.sessionsPlayed, 0),
      globalDevicesShaken: safeNum(rawStats.globalDevicesShaken, DEFAULT_DEVICES_SHAKEN),
    },
    achievements,
    challenges,
  };
}

/**
 * Pure read-only load: NEVER writes to localStorage on initial page load.
 */
export function loadData(storage: Pick<Storage, "getItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined): AppData {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultData();
    }
    return normalizeAppData(JSON.parse(raw));
  } catch {
    return getDefaultData();
  }
}

export function withSessionStarted(data: AppData): AppData {
  return {
    ...data,
    stats: {
      ...data.stats,
      sessionsPlayed: data.stats.sessionsPlayed + 1,
      globalDevicesShaken: data.stats.globalDevicesShaken + 1,
    },
  };
}

export function saveData(
  data: AppData,
  storage: Pick<Storage, "setItem"> | undefined = typeof localStorage !== "undefined" ? localStorage : undefined
) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* Storage full or unavailable — silently fail */
  }
}
