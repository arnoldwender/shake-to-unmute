/**
 * Achievement badges display.
 * Shows locked/unlocked state with unlock timestamps.
 */

import { motion, AnimatePresence } from "framer-motion";
import type { Achievement } from "../lib/storage";

interface Props {
  achievements: Achievement[];
  /** Recently unlocked achievement for the toast notification */
  recentUnlock: Achievement | null;
}

export function Achievements({ achievements, recentUnlock }: Props) {
  const unlocked = achievements.filter((a) => a.unlockedAt !== null);
  const locked = achievements.filter((a) => a.unlockedAt === null);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Achievement unlock toast */}
      <AnimatePresence>
        {recentUnlock && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            style={{
              background: "#00ff4115",
              border: "1px solid #00ff4144",
              padding: "0.75rem 1rem",
              marginBottom: "1rem",
              textAlign: "center",
              boxShadow: "0 0 30px #00ff4122",
            }}
          >
            <div style={{ fontSize: "1.5rem", marginBottom: "0.2rem" }}>
              {recentUnlock.icon}
            </div>
            <div style={{
              fontSize: "0.65rem",
              letterSpacing: "3px",
              color: "#00ff41",
              marginBottom: "0.15rem",
            }}>
              ACHIEVEMENT UNLOCKED
            </div>
            <div style={{
              fontSize: "0.8rem",
              color: "#00ff41",
              fontWeight: "bold",
            }}>
              {recentUnlock.name}
            </div>
            <div style={{ fontSize: "0.6rem", color: "#00ff4188" }}>
              {recentUnlock.description}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{
        fontSize: "0.58rem",
        letterSpacing: "3px",
        color: "#00ff4155",
        marginBottom: "0.6rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}>
        <span>ACHIEVEMENTS ({unlocked.length}/{achievements.length})</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
      </div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))",
        gap: "0.4rem",
      }}>
        {/* Unlocked achievements first */}
        {unlocked.map((a) => (
          <motion.div
            key={a.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              border: "1px solid #00ff4133",
              padding: "0.5rem",
              background: "#00ff4110",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "1.3rem" }}>{a.icon}</div>
            <div style={{
              fontSize: "0.58rem",
              color: "#00ff41",
              letterSpacing: "1px",
              marginTop: "0.2rem",
            }}>
              {a.name}
            </div>
            <div style={{
              fontSize: "0.48rem",
              color: "#00ff4166",
              marginTop: "0.1rem",
            }}>
              {a.description}
            </div>
          </motion.div>
        ))}

        {/* Locked achievements */}
        {locked.map((a) => (
          <div
            key={a.id}
            style={{
              border: "1px solid #ffffff0a",
              padding: "0.5rem",
              background: "#ffffff04",
              textAlign: "center",
              opacity: 0.4,
            }}
          >
            <div style={{ fontSize: "1.3rem", filter: "grayscale(1)" }}>
              {a.icon}
            </div>
            <div style={{
              fontSize: "0.58rem",
              color: "#ffffff44",
              letterSpacing: "1px",
              marginTop: "0.2rem",
            }}>
              ???
            </div>
            <div style={{
              fontSize: "0.48rem",
              color: "#ffffff22",
              marginTop: "0.1rem",
            }}>
              {a.description}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
