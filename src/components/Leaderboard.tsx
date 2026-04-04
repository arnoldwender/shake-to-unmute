/**
 * Shake Leaderboard — displays high scores from localStorage.
 * Shows longest unmute streak, peak intensity, total shakes, max volume.
 */

import { motion } from "framer-motion";
import type { ShakeStats } from "../lib/storage";

interface Props {
  stats: ShakeStats;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export function Leaderboard({ stats }: Props) {
  const entries = [
    { label: "LONGEST STREAK", value: formatDuration(stats.longestStreakMs), icon: "⏱" },
    { label: "PEAK INTENSITY", value: `${Math.round(stats.peakIntensity)}%`, icon: "📊" },
    { label: "TOTAL SHAKES", value: stats.totalShakes.toLocaleString(), icon: "🤝" },
    { label: "MAX VOLUME", value: `${Math.round(stats.maxVolume)}%`, icon: "🔊" },
    { label: "SESSIONS", value: stats.sessionsPlayed.toString(), icon: "🔄" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div style={{
        fontSize: "0.58rem",
        letterSpacing: "3px",
        color: "#00ff4155",
        marginBottom: "0.6rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}>
        <span>HIGH SCORES</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "0.4rem",
      }}>
        {entries.map((entry, i) => (
          <motion.div
            key={entry.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            style={{
              border: "1px solid #00ff4118",
              padding: "0.5rem 0.6rem",
              background: "#00ff4106",
            }}
          >
            <div style={{
              fontSize: "0.5rem",
              letterSpacing: "2px",
              color: "#00ff4155",
              marginBottom: "0.15rem",
            }}>
              {entry.icon} {entry.label}
            </div>
            <div style={{
              fontSize: "0.85rem",
              color: "#00ff41",
              fontFamily: "monospace",
            }}>
              {entry.value}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
