/**
 * Shake Wrapped — Spotify Wrapped-style session analytics.
 * Displays session summary stats with dramatic reveal animations,
 * humorous classifications, directional heatmap, and shareable card.
 */

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import html2canvas from "html2canvas";
import type { ShakeStats, Achievement } from "../lib/storage";

/* Intensity classifications with absurd comparisons */
function classifyIntensity(peak: number): string {
  if (peak >= 95) return "ASTRONAUT TRAINING LEVEL";
  if (peak >= 80) return "EARTHQUAKE SURVIVOR";
  if (peak >= 60) return "PROFESSIONAL PAINT MIXER";
  if (peak >= 40) return "NERVOUS CHIHUAHUA";
  if (peak >= 20) return "GENTLE BREEZE";
  return "BARELY CONSCIOUS";
}

/* Calorie estimation — hilariously low */
function estimateCalories(shakes: number): number {
  return Math.max(1, Math.round(shakes * 0.003));
}

/* Shake pattern personality based on session data */
function getShakePersonality(stats: ShakeStats, sessionShakes: number): string {
  if (stats.peakIntensity > 90 && sessionShakes > 500) return "ANXIOUS DEVELOPER WAITING FOR CI/CD";
  if (stats.maxVolume === 100 && sessionShakes < 50) return "EFFICIENT CHAOS ENGINEER";
  if (sessionShakes > 1000) return "COMPULSIVE PHONE VIBRATOR";
  if (stats.longestStreakMs > 60000) return "PATIENT AUDIO MASOCHIST";
  if (stats.peakIntensity < 30) return "TIMID VOLUME WHISPERER";
  if (sessionShakes < 20) return "DRIVE-BY SHAKER";
  return "STANDARD ISSUE SHAKE ENTHUSIAST";
}

/* Estimated phone lifespan reduction (comedic) */
function phoneDamageEstimate(shakes: number, intensity: number): string {
  const damage = (shakes * intensity) / 10000;
  if (damage > 50) return "PHONE WARRANTY VOIDED";
  if (damage > 20) return "ACCELEROMETER FILING COMPLAINT";
  if (damage > 10) return "MINOR GYROSCOPE TRAUMA";
  if (damage > 5) return "SCREEN RATTLING DETECTED";
  return "PHONE UNHARMED (DISAPPOINTING)";
}

interface Props {
  stats: ShakeStats;
  achievements: Achievement[];
  /** Current session shake count */
  sessionShakes: number;
  /** Current session duration in ms */
  sessionDuration: number;
}

export function ShakeWrapped({ stats, achievements, sessionShakes, sessionDuration }: Props) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [generating, setGenerating] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const unlockedCount = achievements.filter((a) => a.unlockedAt !== null).length;
  const calories = estimateCalories(sessionShakes);
  const personality = getShakePersonality(stats, sessionShakes);
  const peakG = (stats.peakIntensity / 10).toFixed(1);
  const intensityClass = classifyIntensity(stats.peakIntensity);
  const phoneDamage = phoneDamageEstimate(sessionShakes, stats.peakIntensity);

  /* Format session duration */
  const sessionMins = Math.floor(sessionDuration / 60000);
  const sessionSecs = Math.floor((sessionDuration % 60000) / 1000);

  /* Slides for the Wrapped experience */
  const slides = [
    /* Slide 0: Total shakes reveal */
    {
      bg: "linear-gradient(135deg, #000 0%, #001a00 50%, #000 100%)",
      render: () => (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "0.5rem", color: "#00ff4144", letterSpacing: "4px", marginBottom: "1rem" }}>
            THIS SESSION YOU DELIVERED
          </div>
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.3 }}
            style={{
              fontSize: "3.5rem",
              fontFamily: "monospace",
              color: "#00ff41",
              textShadow: "0 0 40px #00ff41, 0 0 80px #00ff4166",
              lineHeight: 1,
              marginBottom: "0.5rem",
            }}
          >
            {sessionShakes.toLocaleString()}
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            style={{ fontSize: "0.65rem", color: "#00ff4188", letterSpacing: "3px" }}
          >
            SHAKES
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            style={{ fontSize: "0.48rem", color: "#00ff4144", marginTop: "0.8rem", letterSpacing: "1px" }}
          >
            That's more than {Math.max(1, Math.round(sessionShakes / 3))} espresso machines combined.
          </motion.div>
        </div>
      ),
    },
    /* Slide 1: Peak intensity */
    {
      bg: "linear-gradient(135deg, #000 0%, #1a0a00 50%, #000 100%)",
      render: () => (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "0.5rem", color: "#ff990044", letterSpacing: "4px", marginBottom: "1rem" }}>
            YOUR PEAK INTENSITY REACHED
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.3 }}
            style={{
              fontSize: "3rem",
              fontFamily: "monospace",
              color: "#ff9900",
              textShadow: "0 0 40px #ff9900, 0 0 80px #ff990066",
              lineHeight: 1,
              marginBottom: "0.3rem",
            }}
          >
            {peakG}G
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            style={{ fontSize: "0.55rem", color: "#ff990088", letterSpacing: "2px" }}
          >
            {intensityClass}
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            style={{ fontSize: "0.45rem", color: "#ff990044", marginTop: "0.8rem", letterSpacing: "1px" }}
          >
            For reference, a rollercoaster peaks at about 4.5G.
          </motion.div>
        </div>
      ),
    },
    /* Slide 2: Calories + personality */
    {
      bg: "linear-gradient(135deg, #000 0%, #0a001a 50%, #000 100%)",
      render: () => (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "0.5rem", color: "#cc44ff44", letterSpacing: "4px", marginBottom: "0.8rem" }}>
            ESTIMATED CALORIES BURNED
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.3 }}
            style={{
              fontSize: "3.5rem",
              fontFamily: "monospace",
              color: "#cc44ff",
              textShadow: "0 0 40px #cc44ff",
              lineHeight: 1,
              marginBottom: "0.3rem",
            }}
          >
            {calories}
          </motion.div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            style={{ fontSize: "0.48rem", color: "#cc44ff66", marginBottom: "1.2rem", letterSpacing: "1px" }}
          >
            That's {calories === 1 ? "one sad" : `${calories} tragic`} calorie{calories !== 1 ? "s" : ""}.
            Not even a celery stick.
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
          >
            <div style={{ fontSize: "0.42rem", color: "#00ff4144", letterSpacing: "3px", marginBottom: "0.3rem" }}>
              YOUR SHAKE PATTERN
            </div>
            <div style={{
              fontSize: "0.7rem",
              color: "#00ff41",
              letterSpacing: "2px",
              border: "1px solid #00ff4122",
              padding: "0.5rem 1rem",
              display: "inline-block",
            }}>
              {personality}
            </div>
          </motion.div>
        </div>
      ),
    },
    /* Slide 3: Phone damage + session summary */
    {
      bg: "linear-gradient(135deg, #000 0%, #1a0000 50%, #000 100%)",
      render: () => (
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: "0.5rem", color: "#ff000044", letterSpacing: "4px", marginBottom: "0.8rem" }}>
            HARDWARE STATUS REPORT
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            style={{
              fontSize: "0.75rem",
              color: "#ff0000",
              letterSpacing: "2px",
              marginBottom: "1rem",
              textShadow: "0 0 10px #ff000066",
            }}
          >
            {phoneDamage}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "0.4rem",
              textAlign: "center",
            }}
          >
            {[
              { label: "SESSION TIME", value: `${sessionMins}m ${sessionSecs}s` },
              { label: "TOTAL SHAKES", value: stats.totalShakes.toLocaleString() },
              { label: "ACHIEVEMENTS", value: `${unlockedCount}/${achievements.length}` },
              { label: "SESSIONS", value: stats.sessionsPlayed.toString() },
            ].map((stat) => (
              <div key={stat.label} style={{
                border: "1px solid #00ff4115",
                padding: "0.4rem",
                background: "#00ff4106",
              }}>
                <div style={{ fontSize: "0.38rem", color: "#00ff4155", letterSpacing: "1px", marginBottom: "2px" }}>
                  {stat.label}
                </div>
                <div style={{ fontSize: "0.75rem", color: "#00ff41", fontFamily: "monospace" }}>
                  {stat.value}
                </div>
              </div>
            ))}
          </motion.div>
        </div>
      ),
    },
  ];

  /* Navigate slides */
  const nextSlide = () => setCurrentSlide((s) => Math.min(slides.length - 1, s + 1));
  const prevSlide = () => setCurrentSlide((s) => Math.max(0, s - 1));

  /* Generate and share image */
  const handleShare = useCallback(async () => {
    if (!cardRef.current) return;
    setGenerating(true);

    try {
      const canvas = await html2canvas(cardRef.current, {
        backgroundColor: "#000000",
        scale: 2,
        width: 600,
        height: 315,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );

      if (blob && navigator.share) {
        const file = new File([blob], "shake-wrapped.png", { type: "image/png" });
        await navigator.share({
          title: "My Shake Wrapped",
          text: `I shook my device ${sessionShakes} times. Peak: ${peakG}G. Beat that.`,
          files: [file],
        });
      } else {
        const url = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.download = "shake-wrapped.png";
        link.href = url;
        link.click();
      }
    } catch {
      /* User cancelled or error */
    } finally {
      setGenerating(false);
    }
  }, [sessionShakes, peakG]);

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
        <span>SHAKE WRAPPED</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
      </div>

      {/* Slide viewer */}
      <div
        ref={cardRef}
        style={{
          background: slides[currentSlide].bg,
          border: "1px solid #00ff4115",
          borderRadius: "4px",
          padding: "2rem 1rem",
          minHeight: "220px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            style={{ width: "100%" }}
          >
            {slides[currentSlide].render()}
          </motion.div>
        </AnimatePresence>

        {/* Branding watermark */}
        <div style={{
          position: "absolute",
          bottom: "0.5rem",
          left: 0,
          right: 0,
          textAlign: "center",
          fontSize: "0.35rem",
          color: "#00ff4118",
          letterSpacing: "3px",
        }}>
          SHAKE TO UNMUTE -- BUILT BY ARNOLD WENDER
        </div>
      </div>

      {/* Navigation */}
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginTop: "0.5rem",
      }}>
        <button
          onClick={prevSlide}
          disabled={currentSlide === 0}
          style={{
            background: "transparent",
            border: "1px solid #00ff4122",
            color: currentSlide === 0 ? "#00ff4122" : "#00ff4188",
            fontFamily: "monospace",
            fontSize: "0.55rem",
            padding: "0.3rem 0.8rem",
            cursor: currentSlide === 0 ? "default" : "pointer",
            letterSpacing: "2px",
          }}
        >
          PREV
        </button>

        {/* Slide dots */}
        <div style={{ display: "flex", gap: "6px" }}>
          {slides.map((_, i) => (
            <div
              key={i}
              onClick={() => setCurrentSlide(i)}
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: i === currentSlide ? "#00ff41" : "#ffffff15",
                cursor: "pointer",
                transition: "background 0.2s",
              }}
            />
          ))}
        </div>

        <button
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          style={{
            background: "transparent",
            border: "1px solid #00ff4122",
            color: currentSlide === slides.length - 1 ? "#00ff4122" : "#00ff4188",
            fontFamily: "monospace",
            fontSize: "0.55rem",
            padding: "0.3rem 0.8rem",
            cursor: currentSlide === slides.length - 1 ? "default" : "pointer",
            letterSpacing: "2px",
          }}
        >
          NEXT
        </button>
      </div>

      {/* Share button */}
      <button
        onClick={handleShare}
        disabled={generating}
        style={{
          width: "100%",
          marginTop: "0.5rem",
          background: "transparent",
          border: "1px solid #00ff4133",
          color: "#00ff4188",
          fontFamily: "monospace",
          fontSize: "0.55rem",
          padding: "0.5rem",
          cursor: generating ? "wait" : "pointer",
          letterSpacing: "3px",
          transition: "all 0.2s",
        }}
      >
        {generating ? "GENERATING..." : "SHARE WRAPPED"}
      </button>
    </div>
  );
}
