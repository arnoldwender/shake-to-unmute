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
        color: "#24cc52",
        marginBottom: "0.6rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}>
        <span>CHALLENGES</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4133" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        {challenges.map((challenge) => (
          <motion.button
            type="button"
            key={challenge.id}
            layout
            disabled={challenge.completed}
            style={{
              width: "100%",
              textAlign: "left",
              fontFamily: "monospace",
              border: `1px solid ${challenge.active ? "#00ff4166" : challenge.completed ? "#00ff4144" : "#24cc5244"}`,
              padding: "0.6rem 0.75rem",
              background: challenge.active ? "#00ff4114" : challenge.completed ? "#00ff410c" : "#0a0a0a",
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
                  color: challenge.completed ? "#38d968" : challenge.active ? "#00ff41" : "#d4d4d8",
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
                    color: "#24cc52",
                    letterSpacing: "1px",
                  }}>
                    COMPLETED
                  </div>
                )}
              </div>
              <div style={{
                fontSize: "0.55rem",
                color: challenge.active ? "#38d968" : "#9ca3af",
              }}>
                {challenge.description}
              </div>
              {!challenge.completed && !challenge.active && (
                <div style={{
                  fontSize: "0.48rem",
                  color: "#9ca3af",
                  marginTop: "0.2rem",
                  letterSpacing: "2px",
                }}>
                  TAP TO START
                </div>
              )}
            </div>
          </motion.button>
        ))}
      </div>
    </motion.div>
  );
}
