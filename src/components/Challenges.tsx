/**
 * Shake Challenges — mini-games with progress tracking.
 * Each challenge has specific goals (hold volume, speed runs, etc.)
 */

import { motion } from "framer-motion";
import type { Challenge } from "../lib/storage";

interface Props {
  challenges: Challenge[];
  onActivate: (id: string) => void;
}

export function Challenges({ challenges, onActivate }: Props) {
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
        <span>CHALLENGES</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        {challenges.map((challenge) => (
          <motion.div
            key={challenge.id}
            layout
            style={{
              border: `1px solid ${challenge.active ? "#00ff4144" : challenge.completed ? "#00ff4122" : "#ffffff0a"}`,
              padding: "0.6rem 0.75rem",
              background: challenge.active ? "#00ff4110" : challenge.completed ? "#00ff4108" : "#ffffff04",
              cursor: challenge.completed ? "default" : "pointer",
              position: "relative",
              overflow: "hidden",
            }}
            onClick={() => {
              if (!challenge.completed && !challenge.active) onActivate(challenge.id);
            }}
            whileHover={!challenge.completed && !challenge.active ? { scale: 1.01 } : {}}
            whileTap={!challenge.completed && !challenge.active ? { scale: 0.99 } : {}}
          >
            {/* Progress bar background */}
            {challenge.active && (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${challenge.progress}%`,
                  background: "#00ff4112",
                  transition: "width 0.3s ease",
                }}
              />
            )}

            <div style={{ position: "relative", zIndex: 1 }}>
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.2rem",
              }}>
                <div style={{
                  fontSize: "0.7rem",
                  color: challenge.completed ? "#00ff4188" : challenge.active ? "#00ff41" : "#ffffff66",
                  letterSpacing: "1px",
                }}>
                  {challenge.completed ? "✓ " : challenge.active ? "► " : ""}{challenge.name}
                </div>
                {challenge.active && (
                  <div style={{
                    fontSize: "0.6rem",
                    color: "#00ff41",
                    fontFamily: "monospace",
                  }}>
                    {Math.round(challenge.progress)}%
                  </div>
                )}
                {challenge.completed && (
                  <div style={{
                    fontSize: "0.5rem",
                    color: "#00ff4155",
                    letterSpacing: "1px",
                  }}>
                    COMPLETED
                  </div>
                )}
              </div>
              <div style={{
                fontSize: "0.55rem",
                color: challenge.active ? "#00ff4177" : "#ffffff33",
              }}>
                {challenge.description}
              </div>
              {!challenge.completed && !challenge.active && (
                <div style={{
                  fontSize: "0.48rem",
                  color: "#ffffff22",
                  marginTop: "0.2rem",
                  letterSpacing: "2px",
                }}>
                  TAP TO START
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
