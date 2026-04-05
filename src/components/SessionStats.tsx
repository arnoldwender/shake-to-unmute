/**
 * Session Stats — Spotify Wrapped-style end-of-session summary.
 * Displays shake count, peak intensity, calories burned, and shake pattern
 * with a dramatic reveal aesthetic matching the green terminal theme.
 */

import { useState, useEffect } from "react";
import { motion } from "framer-motion";

/* Intensity level descriptions with absurd comparisons */
function getIntensityLabel(peakG: number): string {
  if (peakG >= 9.0) return "ASTRONAUT LEVEL";
  if (peakG >= 7.0) return "EARTHQUAKE SURVIVOR";
  if (peakG >= 5.0) return "PROFESSIONAL PAINT MIXER";
  if (peakG >= 3.0) return "NERVOUS CHIHUAHUA";
  if (peakG >= 1.0) return "GENTLE BREEZE";
  return "BARELY CONSCIOUS";
}

/* Shake pattern personality assignments */
function getShakePattern(shakes: number, peak: number): string {
  if (shakes > 500 && peak > 80) return "ANXIOUS DEVELOPER WAITING FOR CI/CD";
  if (shakes > 300 && peak < 40) return "MINDFUL SHAKER (YOGA EDITION)";
  if (shakes < 20 && peak > 90) return "ONE VIOLENT OUTBURST";
  if (shakes > 1000) return "COMPULSIVE PHONE VIBRATOR";
  if (peak < 15) return "TIMID VOLUME WHISPERER";
  if (shakes < 10) return "DRIVE-BY SHAKER";
  if (shakes > 200) return "CHRONIC WRIST ENDANGERER";
  return "STANDARD ISSUE SHAKE ENTHUSIAST";
}

interface Props {
  /** Total shakes this session */
  sessionShakes: number;
  /** Peak intensity 0-100 */
  peakIntensity: number;
  /** Whether user is currently shaking */
  isShaking: boolean;
}

export function SessionStats({ sessionShakes, peakIntensity, isShaking }: Props) {
  const [revealed, setRevealed] = useState(false);

  /* Auto-reveal after first shake activity */
  useEffect(() => {
    if (sessionShakes > 0 && !revealed) {
      setRevealed(true);
    }
  }, [sessionShakes, revealed]);

  /* Convert intensity to fake G-force for display */
  const peakG = (peakIntensity / 10).toFixed(1);
  const intensityLabel = getIntensityLabel(peakIntensity / 10);
  const pattern = getShakePattern(sessionShakes, peakIntensity);

  /* Calories burned — hilariously low on purpose */
  const calories = Math.max(1, Math.min(3, Math.round(sessionShakes * 0.002)));

  /* Stats to display in the grid */
  const stats = [
    {
      label: "SHAKES THIS SESSION",
      value: sessionShakes.toLocaleString(),
      sub: sessionShakes > 100 ? "your wrist filed a complaint" : "rookie numbers",
      color: "#00ff41",
    },
    {
      label: "PEAK INTENSITY",
      value: `${peakG}G`,
      sub: intensityLabel.toLowerCase(),
      color: "#ff9900",
    },
    {
      label: "CALORIES BURNED",
      value: calories.toString(),
      sub: calories >= 3 ? "basically a marathon" : "not even a tic-tac",
      color: "#cc44ff",
    },
    {
      label: "SHAKE PATTERN",
      value: "",
      sub: pattern,
      color: "#00ff41",
      isPattern: true,
    },
  ];

  if (!revealed) return null;

  return (
    <div>
      {/* Section header */}
      <div style={{
        fontSize: "0.58rem",
        letterSpacing: "3px",
        color: "#00ff4155",
        marginBottom: "0.8rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}>
        <span>SESSION WRAPPED</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
        <span style={{
          color: isShaking ? "#ff990088" : "#00ff4133",
          transition: "color 0.2s",
        }}>
          LIVE
        </span>
      </div>

      {/* Stats grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: "6px",
      }}>
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.12, duration: 0.4 }}
            style={{
              background: "#0a0a0a",
              border: "1px solid #ffffff0a",
              borderRadius: "2px",
              padding: "0.6rem",
              /* Pattern stat spans full width */
              ...(stat.isPattern ? { gridColumn: "1 / -1" } : {}),
            }}
          >
            {/* Stat label */}
            <div style={{
              fontSize: "0.38rem",
              color: "#ffffff33",
              letterSpacing: "2px",
              marginBottom: "0.3rem",
            }}>
              {stat.label}
            </div>

            {/* Stat value (skip for pattern — it's all in the sub) */}
            {!stat.isPattern && (
              <motion.div
                animate={{
                  textShadow: isShaking
                    ? `0 0 12px ${stat.color}66`
                    : `0 0 4px ${stat.color}22`,
                }}
                style={{
                  fontSize: "1.4rem",
                  fontFamily: "monospace",
                  color: stat.color,
                  lineHeight: 1,
                  marginBottom: "0.2rem",
                }}
              >
                {stat.value}
              </motion.div>
            )}

            {/* Sub-label / description */}
            <div style={{
              fontSize: stat.isPattern ? "0.55rem" : "0.38rem",
              color: stat.isPattern ? stat.color : "#ffffff44",
              letterSpacing: stat.isPattern ? "2px" : "1px",
              lineHeight: "1.4",
              ...(stat.isPattern ? {
                textAlign: "center" as const,
                padding: "0.3rem 0",
                textShadow: `0 0 8px ${stat.color}33`,
              } : {}),
            }}>
              {stat.sub}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
