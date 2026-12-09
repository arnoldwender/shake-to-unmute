/**
 * Shake To Unmute — The only volume control that requires physical effort.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { VolumeBar } from "./components/VolumeBar";
import { Leaderboard } from "./components/Leaderboard";
import { Achievements } from "./components/Achievements";
import { Challenges } from "./components/Challenges";
import { CalmMode } from "./components/CalmMode";
import { ShareCard } from "./components/ShareCard";
import { MouseTrail } from "./components/MouseTrail";
import { AudioMixer } from "./components/AudioMixer";
import { SessionStats } from "./components/SessionStats";
import { useMouseShake } from "./hooks/useMouseShake";
import { initAudio, updateAudio, muteAudio } from "./lib/audio";
import { shouldReduceMotionOrData } from "./lib/motionGuards";
import {
  CHANGELOG_ENTRIES,
  PRO_FEATURES,
  MESSAGES,
  DESKTOP_MESSAGES,
  VOLUME_LABELS,
  DECAY_RATE,
  DECAY_INTERVAL,
  IDLE_MESSAGES,
  THOUSAND_MESSAGES,
  glitchText,
} from "./data/shakeContent";
import {
  loadData,
  saveData,
  withSessionStarted,
  type AppData,
  type Achievement,
} from "./lib/storage";

export default function App() {
  const [volume, setVolume] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [message, setMessage] = useState(MESSAGES[0]);
  const [shakeCount, setShakeCount] = useState(0);
  const [permission, setPermission] = useState("unknown");
  const [shakeIntensity, setShakeIntensity] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [titleGlitch, setTitleGlitch] = useState("SHAKE TO UNMUTE");
  const [activeTab, setActiveTab] = useState<"main" | "scores" | "challenges" | "share">("main");

  const [appData, setAppData] = useState<AppData>(() => loadData());
  const appDataRef = useRef(appData);
  useEffect(() => {
    appDataRef.current = appData;
  }, [appData]);

  const [recentUnlock, setRecentUnlock] = useState<Achievement | null>(null);
  const unlockTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [maxChaosFlash, setMaxChaosFlash] = useState(false);
  const [easterEggMsg, setEasterEggMsg] = useState<string | null>(null);
  const easterEggTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const volumeAboveZeroSince = useRef<number | null>(null);
  const volumeAt100Since = useRef<number | null>(null);
  const volumeAbove80Since = useRef<number | null>(null);
  const volumeAt50Since = useRef<number | null>(null);
  const lastIdleCheck = useRef(Date.now());
  const hasHitMax = useRef(false);
  const audioStarted = useRef(false);
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0 });
  const shakeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const volumeRef = useRef(0);
  const shakingRef = useRef(false);

  const mouseShake = useMouseShake(permission === "granted");

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    shakingRef.current = shaking;
  }, [shaking]);

  useEffect(() => {
    return () => {
      if (unlockTimeout.current) clearTimeout(unlockTimeout.current);
      if (easterEggTimeout.current) clearTimeout(easterEggTimeout.current);
      if (shakeTimeout.current) clearTimeout(shakeTimeout.current);
    };
  }, []);

  const showEasterEgg = useCallback((msg: string) => {
    setEasterEggMsg(msg);
    if (easterEggTimeout.current) clearTimeout(easterEggTimeout.current);
    easterEggTimeout.current = setTimeout(() => setEasterEggMsg(null), 3000);
  }, []);

  const updateStats = useCallback((partial: Partial<AppData["stats"]>) => {
    setAppData((prev) => {
      const next = {
        ...prev,
        stats: { ...prev.stats, ...partial },
      };
      saveData(next);
      return next;
    });
  }, []);

  const unlockAchievement = useCallback((id: string) => {
    setAppData((prev) => {
      const existing = prev.achievements.find((a) => a.id === id);
      if (!existing || existing.unlockedAt) return prev;

      const updated: AppData = {
        ...prev,
        achievements: prev.achievements.map((a) =>
          a.id === id ? { ...a, unlockedAt: Date.now() } : a
        ),
      };
      saveData(updated);

      const unlocked = updated.achievements.find((a) => a.id === id) ?? null;
      setRecentUnlock(unlocked);
      if (unlockTimeout.current) clearTimeout(unlockTimeout.current);
      unlockTimeout.current = setTimeout(() => setRecentUnlock(null), 3500);

      return updated;
    });
  }, []);

  const updateChallengeProgress = useCallback((id: string, progress: number) => {
    setAppData((prev) => {
      const ch = prev.challenges.find((c) => c.id === id);
      if (!ch || !ch.active || ch.completed) return prev;

      const updated: AppData = {
        ...prev,
        challenges: prev.challenges.map((c) => (c.id === id ? { ...c, progress } : c)),
      };
      saveData(updated);
      return updated;
    });
  }, []);

  const triggerConfetti = useCallback(async (opts: {
    particleCount: number;
    spread: number;
    origin: { y: number };
    colors: string[];
    gravity?: number;
  }) => {
    if (shouldReduceMotionOrData()) return;
    try {
      const { default: confetti } = await import("canvas-confetti");
      confetti(opts);
    } catch {
      /* Optional enhancement */
    }
  }, []);

  const completeChallenge = useCallback(
    (id: string) => {
      setAppData((prev) => {
        const ch = prev.challenges.find((c) => c.id === id);
        if (!ch || !ch.active || ch.completed) return prev;

        const updated: AppData = {
          ...prev,
          challenges: prev.challenges.map((c) =>
            c.id === id
              ? { ...c, completed: true, completedAt: Date.now(), progress: 100 }
              : c
          ),
        };
        saveData(updated);
        return updated;
      });

      void triggerConfetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
        colors: ["#00ff41", "#00cc33"],
      });
    },
    [triggerConfetti]
  );

  const activateChallenge = useCallback((id: string) => {
    setAppData((prev) => {
      const updated: AppData = {
        ...prev,
        challenges: prev.challenges.map((c) => ({
          ...c,
          active: c.id === id ? true : c.active,
          progress: c.id === id ? 0 : c.progress,
        })),
      };
      saveData(updated);
      return updated;
    });

    volumeAbove80Since.current = null;
    volumeAt50Since.current = null;
  }, []);

  /* Title Glitch Effect */
  useEffect(() => {
    const base = "SHAKE TO UNMUTE";
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const iv = setInterval(() => {
      if (shouldReduceMotionOrData()) return;
      setTitleGlitch(glitchText(base, 0.15));
      resetTimer = setTimeout(() => setTitleGlitch(base), 120);
    }, 3500);
    return () => {
      clearInterval(iv);
      if (resetTimer) clearTimeout(resetTimer);
    };
  }, []);

  /* Volume Decay */
  useEffect(() => {
    if (permission !== "granted") return;

    const iv = setInterval(() => {
      if (!shakingRef.current) {
        setVolume((v) => {
          const next = Math.max(0, v - DECAY_RATE);
          if (next <= 0) {
            muteAudio();
            volumeAboveZeroSince.current = null;
            volumeAt100Since.current = null;
            volumeAbove80Since.current = null;
            volumeAt50Since.current = null;
          }
          return next;
        });
      }
    }, DECAY_INTERVAL);

    return () => clearInterval(iv);
  }, [permission]);

  /* Audio Sync */
  useEffect(() => {
    if (permission === "granted" && volume > 0) {
      updateAudio(volume);
    }
  }, [volume, permission]);

  /* Idle Easter Egg */
  useEffect(() => {
    if (permission !== "granted") return;

    const iv = setInterval(() => {
      const now = Date.now();
      if (!shakingRef.current && volumeRef.current === 0 && now - lastIdleCheck.current > 30000) {
        const msg = IDLE_MESSAGES[Math.floor(Math.random() * IDLE_MESSAGES.length)];
        showEasterEgg(msg);
        lastIdleCheck.current = now;
      }
    }, 5000);

    return () => clearInterval(iv);
  }, [permission, showEasterEgg]);

  /* Streak & Challenge Tracking */
  useEffect(() => {
    if (permission !== "granted") return;

    const iv = setInterval(() => {
      const now = Date.now();
      const v = volumeRef.current;
      const snapshot = appDataRef.current;

      if (v > 0 && !volumeAboveZeroSince.current) {
        volumeAboveZeroSince.current = now;
      }
      if (v > 0 && volumeAboveZeroSince.current) {
        const streak = now - volumeAboveZeroSince.current;
        if (streak > snapshot.stats.longestStreakMs) {
          updateStats({ longestStreakMs: streak });
        }
      }

      if (v >= 99) {
        if (!volumeAt100Since.current) volumeAt100Since.current = now;
        if (now - volumeAt100Since.current >= 5000) {
          unlockAchievement("dj-mode");
        }
      } else {
        volumeAt100Since.current = null;
      }

      if (v >= 80) {
        if (!volumeAbove80Since.current) volumeAbove80Since.current = now;
        const above80Duration = now - volumeAbove80Since.current;
        updateChallengeProgress("above-80", Math.min(100, (above80Duration / 15000) * 100));
        if (above80Duration >= 15000) {
          completeChallenge("above-80");
        }
      } else {
        volumeAbove80Since.current = null;
        const ch = snapshot.challenges.find((c) => c.id === "above-80");
        if (ch?.active && !ch.completed) {
          updateChallengeProgress("above-80", 0);
        }
      }

      if (v >= 45 && v <= 55) {
        if (!volumeAt50Since.current) volumeAt50Since.current = now;
        const at50Duration = now - volumeAt50Since.current;
        updateChallengeProgress("hold-50", Math.min(100, (at50Duration / 10000) * 100));
        if (at50Duration >= 10000) {
          completeChallenge("hold-50");
        }
      } else {
        volumeAt50Since.current = null;
        const ch = snapshot.challenges.find((c) => c.id === "hold-50");
        if (ch?.active && !ch.completed) {
          updateChallengeProgress("hold-50", 0);
        }
      }

      if (v > 0 && volumeAboveZeroSince.current && now - volumeAboveZeroSince.current >= 60000) {
        unlockAchievement("marathon");
      }
    }, 500);

    return () => clearInterval(iv);
  }, [permission, unlockAchievement, updateStats, updateChallengeProgress, completeChallenge]);

  /* Confetti + Flash on Max Volume */
  useEffect(() => {
    if (volume >= 99 && !hasHitMax.current) {
      hasHitMax.current = true;
      let flashTimer: ReturnType<typeof setTimeout> | null = null;
      if (!shouldReduceMotionOrData()) {
        setMaxChaosFlash(true);
        flashTimer = setTimeout(() => setMaxChaosFlash(false), 600);
      }

      void triggerConfetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#00ff41", "#00cc33", "#33ff66", "#ff9900", "#ff0000"],
        gravity: 1.2,
      });

      showEasterEgg("MAXIMUM CHAOS ACHIEVED");
      return () => {
        if (flashTimer) clearTimeout(flashTimer);
      };
    }
    if (volume < 50) {
      hasHitMax.current = false;
    }
  }, [volume, showEasterEgg, triggerConfetti]);

  const processShake = useCallback(
    (intensity: number) => {
      if (!audioStarted.current) {
        initAudio();
        audioStarted.current = true;
      }

      lastIdleCheck.current = Date.now();
      const snapshot = appDataRef.current;

      setShakeIntensity(Math.min(100, intensity * 3));
      setShaking(true);
      setShakeCount((c) => {
        const next = c + 1;
        const totalNext = snapshot.stats.totalShakes + 1;
        if (totalNext >= 1) unlockAchievement("first-shake");
        if (totalNext >= 100) unlockAchievement("arm-day");
        if (totalNext >= 1000) {
          unlockAchievement("thousand");
          if (totalNext === 1000) {
            showEasterEgg(THOUSAND_MESSAGES[Math.floor(Math.random() * THOUSAND_MESSAGES.length)]);
          }
        }
        if (totalNext >= 5000) unlockAchievement("five-k");

        updateStats({
          totalShakes: totalNext,
          peakIntensity: Math.max(snapshot.stats.peakIntensity, Math.min(100, intensity * 3)),
        });

        return next;
      });

      const increase = Math.min(intensity * 0.8, 8);
      setVolume((v) => {
        const next = Math.min(100, v + increase);
        if (next > snapshot.stats.maxVolume) {
          updateStats({ maxVolume: next });
        }
        if (next >= 50) unlockAchievement("half-century");
        if (next >= 90) unlockAchievement("loud-neighbor");
        if (next >= 99) unlockAchievement("earthquake");
        if (snapshot.stats.sessionsPlayed >= 10) unlockAchievement("persistent");
        return next;
      });

      const allMessages = mouseShake.isDesktopMode
        ? [...MESSAGES, ...DESKTOP_MESSAGES]
        : MESSAGES;
      setMessage(allMessages[Math.floor(Math.random() * allMessages.length)]);

      setHistory((h) => [
        ...h.slice(-4),
        `+${increase.toFixed(1)} (${mouseShake.isDesktopMode ? "mouse" : "shake"} d=${intensity.toFixed(1)})`,
      ]);

      if (!volumeAboveZeroSince.current) {
        volumeAboveZeroSince.current = Date.now();
      }

      if (shakeTimeout.current) clearTimeout(shakeTimeout.current);
      shakeTimeout.current = setTimeout(() => {
        setShaking(false);
      }, 400);
    },
    [mouseShake.isDesktopMode, showEasterEgg, unlockAchievement, updateStats]
  );

  const handleMotion = useCallback(
    (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;

      const prev = lastAccelRef.current;
      const intensity = Math.abs(x - prev.x) + Math.abs(y - prev.y) + Math.abs(z - prev.z);
      lastAccelRef.current = { x, y, z };

      if (intensity > 8) {
        processShake(intensity);
      }
    },
    [processShake]
  );

  useEffect(() => {
    return () => {
      window.removeEventListener("devicemotion", handleMotion);
    };
  }, [handleMotion]);

  useEffect(() => {
    if (!mouseShake.isDesktopMode || permission !== "granted") return;
    if (mouseShake.isShaking && mouseShake.intensity > 25) {
      processShake(mouseShake.intensity / 5);
    }
    setShakeIntensity(mouseShake.intensity);
  }, [mouseShake.isShaking, mouseShake.intensity, mouseShake.isDesktopMode, permission, processShake]);

  function startInteractiveSession() {
    setAppData((prev) => {
      const next = withSessionStarted(prev);
      saveData(next);
      return next;
    });
  }

  function requestPermission() {
    startInteractiveSession();

    if (!audioStarted.current) {
      initAudio();
      audioStarted.current = true;
    }

    const DME = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (
      typeof DeviceMotionEvent !== "undefined" &&
      typeof DME.requestPermission === "function"
    ) {
      DME.requestPermission()
        .then((state: string) => {
          setPermission(state);
          if (state === "granted") {
            window.addEventListener("devicemotion", handleMotion);
          }
        })
        .catch(() => setPermission("denied"));
    } else {
      setPermission("granted");
      if (typeof DeviceMotionEvent !== "undefined") {
        window.addEventListener("devicemotion", handleMotion);
      }
    }
  }

  const volumeLabel = VOLUME_LABELS.reduce(
    (acc, cur) => (volume >= cur.v ? cur : acc),
    VOLUME_LABELS[0]
  );

  const decayTimeLeft =
    volume > 0 ? Math.ceil((volume / DECAY_RATE) * (DECAY_INTERVAL / 1000)) : 0;

  const globalShaken = appData.stats.globalDevicesShaken.toLocaleString();
  const globalSore = Math.floor(appData.stats.globalDevicesShaken * 0.73).toLocaleString();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#000000",
        color: "#00ff41",
        fontFamily: "monospace",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* CRT scan lines overlay */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,65,0.015) 2px,rgba(0,255,65,0.015) 4px)",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          background:
            "radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,0.7) 100%)",
          pointerEvents: "none",
          zIndex: 9998,
        }}
      />
      <div
        aria-hidden="true"
        className="scanline-bar"
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          height: "2px",
          background: "rgba(0,255,65,0.06)",
          zIndex: 9997,
          pointerEvents: "none",
        }}
      />

      {maxChaosFlash && (
        <div
          aria-hidden="true"
          className="flash-screen"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9996,
            pointerEvents: "none",
          }}
        />
      )}

      {mouseShake.isDesktopMode && permission === "granted" && (
        <MouseTrail trail={mouseShake.trail} intensity={mouseShake.intensity} />
      )}

      {easterEggMsg && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{
            position: "fixed",
            top: "15%",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 10000,
            background: "#000000ee",
            border: "2px solid #ff7a7a",
            padding: "1rem 1.5rem",
            fontSize: "clamp(0.8rem, 3vw, 1.1rem)",
            color: "#ff8585",
            textAlign: "center",
            letterSpacing: "2px",
            pointerEvents: "none",
            maxWidth: "90vw",
          }}
        >
          {easterEggMsg}
        </motion.div>
      )}

      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        <header
          style={{
            textAlign: "center",
            marginBottom: "2rem",
            borderBottom: "1px solid #00ff4144",
            paddingBottom: "1.5rem",
          }}
        >
          <div
            style={{
              fontSize: "0.7rem",
              letterSpacing: "4px",
              color: "#24cc52",
              marginBottom: "0.5rem",
            }}
          >
            ARNOLD WENDER HAPTIC AUDIO SUITE
          </div>
          <motion.h1
            className={shaking ? "shaking" : ""}
            style={{
              fontSize: "clamp(1.4rem,5vw,2.5rem)",
              fontWeight: "normal",
              margin: "0 0 0.3rem",
              letterSpacing: "4px",
              color: "#00ff41",
              textShadow: "0 0 20px #00ff41",
            }}
          >
            {titleGlitch}
          </motion.h1>
          <div
            style={{
              fontSize: "0.75rem",
              color: "#38d968",
              letterSpacing: "2px",
            }}
          >
            v6.6.6 -- THE ONLY VOLUME CONTROL THAT REQUIRES PHYSICAL EFFORT
          </div>
          <div
            style={{
              marginTop: "0.75rem",
              display: "flex",
              justifyContent: "center",
              gap: "1rem",
              fontSize: "0.68rem",
              color: "#24cc52",
              flexWrap: "wrap",
            }}
          >
            <span>ARM DAY CERTIFIED</span>
            <span>GYROSCOPE POWERED</span>
            <span>NEIGHBORS WARNED</span>
            <span>FITT&apos;S LAW BROKEN</span>
          </div>

          <div
            style={{
              marginTop: "0.8rem",
              fontSize: "0.68rem",
              letterSpacing: "2px",
              color: "#24cc52",
            }}
          >
            {globalShaken} DEVICES SHAKEN -- {globalSore} ARMS SORE
          </div>
        </header>

        <main id="main-content">
          {permission === "unknown" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              style={{ textAlign: "center", padding: "2rem 0" }}
            >
              <motion.div
                aria-hidden="true"
                animate={{ rotate: [0, -5, 5, -5, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
                style={{ fontSize: "4rem", marginBottom: "1rem" }}
              >
                📱
              </motion.div>
              <div
                style={{
                  fontSize: "0.85rem",
                  color: "#38d968",
                  marginBottom: "1.5rem",
                  lineHeight: "1.8",
                  letterSpacing: "1px",
                }}
              >
                This volume control requires{" "}
                {mouseShake.isDesktopMode
                  ? "violent mouse movements"
                  : "access to your device motion sensor"}
                .<br />
                <span style={{ color: "#ffaa33" }}>
                  No {mouseShake.isDesktopMode ? "mouse shaking" : "motion"} = no audio. This is a feature, not a bug.
                </span>
              </div>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03, boxShadow: "0 0 30px #00ff4144" }}
                whileTap={{ scale: 0.97 }}
                onClick={requestPermission}
                style={{
                  background: "transparent",
                  border: "1px solid #00ff41",
                  color: "#00ff41",
                  fontFamily: "monospace",
                  fontSize: "0.85rem",
                  padding: "0.75rem 2rem",
                  minHeight: "44px",
                  cursor: "pointer",
                  letterSpacing: "3px",
                  boxShadow: "0 0 20px #00ff4133",
                }}
              >
                {mouseShake.isDesktopMode ? "ENABLE MOUSE SHAKE" : "GRANT MOTION ACCESS"}
              </motion.button>
            </motion.div>
          )}

          {permission === "denied" && (
            <div
              role="status"
              style={{
                textAlign: "center",
                padding: "2rem",
                border: "1px solid #ff7a7a66",
                color: "#ff8585",
                fontSize: "0.85rem",
                lineHeight: "1.8",
              }}
            >
              MOTION ACCESS DENIED
              <br />
              <span style={{ fontSize: "0.75rem", color: "#d4d4d8" }}>
                You have chosen silence. A valid life choice.
              </span>
            </div>
          )}

          {permission === "granted" && (
            <div>
              <motion.div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                <motion.div
                  className={shaking ? "shaking" : ""}
                  animate={{
                    scale: shaking ? [1, 1.05, 1] : 1,
                    textShadow: `0 0 ${30 + volume * 0.5}px ${
                      volume > 80 ? "#ff7a7a" : volume > 50 ? "#ffaa33" : "#00ff41"
                    }`,
                  }}
                  transition={{ duration: 0.1 }}
                  style={{
                    fontSize: "6rem",
                    fontFamily: "monospace",
                    letterSpacing: "-4px",
                    color:
                      volume > 80
                        ? "#ff7a7a"
                        : volume > 50
                        ? "#ffaa33"
                        : "#00ff41",
                    lineHeight: 1,
                  }}
                >
                  {Math.round(volume)}
                </motion.div>
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    fontSize: "0.72rem",
                    color: "#38d968",
                    letterSpacing: "3px",
                    marginTop: "0.25rem",
                  }}
                >
                  {volumeLabel.label}
                </div>

                {volume > 0 && !shaking && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                      fontSize: "0.68rem",
                      color: "#ff7a7a",
                      letterSpacing: "2px",
                      marginTop: "0.4rem",
                    }}
                  >
                    DECAY IN {decayTimeLeft}s
                  </motion.div>
                )}
              </motion.div>

              <div style={{ marginBottom: "1.5rem" }}>
                <VolumeBar volume={volume} />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    letterSpacing: "3px",
                    color: "#38d968",
                    marginBottom: "0.4rem",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>
                    {mouseShake.isDesktopMode ? "MOUSE" : "SHAKE"} INTENSITY: {Math.round(shakeIntensity)}%
                  </span>
                  <span style={{ color: "#24cc52" }}>
                    {mouseShake.isDesktopMode ? "DESKTOP MODE" : "MOBILE MODE"}
                  </span>
                </div>
                <div style={{ height: "6px", background: "#00ff4122", borderRadius: "3px", overflow: "hidden" }}>
                  <motion.div
                    animate={{ width: `${shakeIntensity}%` }}
                    transition={{ duration: 0.1 }}
                    style={{
                      height: "100%",
                      background:
                        shakeIntensity > 80
                          ? "#ff7a7a"
                          : shakeIntensity > 50
                          ? "#ffaa33"
                          : "#00ff41",
                      borderRadius: "3px",
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  textAlign: "center",
                  marginBottom: "1.5rem",
                  minHeight: "2rem",
                }}
              >
                <motion.div
                  className={shaking ? "pulsing" : ""}
                  animate={{
                    color: shaking ? "#ffaa33" : "#38d968",
                  }}
                  style={{
                    fontSize: "0.85rem",
                    letterSpacing: "2px",
                  }}
                >
                  {message}
                </motion.div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "0.5rem",
                  marginBottom: "1.5rem",
                }}
              >
                {[
                  { label: "TOTAL SHAKES", value: shakeCount },
                  { label: "CURRENT VOLUME", value: `${Math.round(volume)}%` },
                  {
                    label: mouseShake.isDesktopMode ? "INPUT" : "SHAKE STATUS",
                    value: shaking
                      ? "ACTIVE"
                      : mouseShake.isDesktopMode
                      ? "MOVE MOUSE"
                      : "IDLE",
                  },
                  { label: "DECAY RATE", value: `${DECAY_RATE}%/${DECAY_INTERVAL}ms` },
                ].map((s, i) => (
                  <motion.div
                    key={i}
                    style={{
                      border: "1px solid #00ff4144",
                      padding: "0.6rem 0.75rem",
                      background: "#00ff4108",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.62rem",
                        letterSpacing: "2px",
                        color: "#38d968",
                        marginBottom: "0.2rem",
                      }}
                    >
                      {s.label}
                    </div>
                    <div style={{ fontSize: "0.88rem", color: "#00ff41" }}>
                      {s.value}
                    </div>
                  </motion.div>
                ))}
              </div>

              {history.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ marginBottom: "1.5rem" }}
                >
                  <div
                    style={{
                      fontSize: "0.65rem",
                      letterSpacing: "3px",
                      color: "#24cc52",
                      marginBottom: "0.5rem",
                    }}
                  >
                    SHAKE LOG
                  </div>
                  {history.map((h, i) => (
                    <motion.div
                      key={`${i}-${h}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      style={{
                        fontSize: "0.7rem",
                        color: "#38d968",
                        lineHeight: "1.8",
                      }}
                    >
                      {">"} {h}
                    </motion.div>
                  ))}
                </motion.div>
              )}

              {volume > 0 && !shaking && (
                <div
                  style={{
                    textAlign: "center",
                    fontSize: "0.68rem",
                    color: "#ff8585",
                    letterSpacing: "2px",
                    animation: "blink 1s infinite",
                    marginBottom: "1.5rem",
                  }}
                >
                  WARNING: VOLUME DECAYING -- KEEP SHAKING TO MAINTAIN
                </div>
              )}

              <div style={{ marginBottom: "1.5rem" }}>
                <CalmMode />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <AudioMixer
                  shakeIntensity={shakeIntensity}
                  volume={volume}
                  isShaking={shaking}
                />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <SessionStats
                  sessionShakes={shakeCount}
                  peakIntensity={appData.stats.peakIntensity}
                  isShaking={shaking}
                />
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    letterSpacing: "3px",
                    color: "#24cc52",
                    marginBottom: "0.8rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <span>CHANGELOG</span>
                  <div style={{ flex: 1, height: "1px", background: "#00ff4133" }} />
                </div>

                <div
                  style={{
                    background: "#0a0a0a",
                    border: "1px solid #ffffff22",
                    borderRadius: "2px",
                    padding: "0.75rem",
                  }}
                >
                  {CHANGELOG_ENTRIES.map((release) => (
                    <div key={release.version} style={{ marginBottom: "0.75rem" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "0.4rem",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "0.68rem",
                            color: "#00ff41",
                            letterSpacing: "2px",
                            fontFamily: "monospace",
                          }}
                        >
                          v{release.version}
                        </span>
                        <span
                          style={{
                            fontSize: "0.62rem",
                            color: "#9ca3af",
                            letterSpacing: "1px",
                          }}
                        >
                          {release.date}
                        </span>
                      </div>
                      {release.entries.map((entry, j) => (
                        <div
                          key={j}
                          style={{
                            fontSize: "0.65rem",
                            color: "#d4d4d8",
                            lineHeight: "1.7",
                            paddingLeft: "0.5rem",
                            borderLeft: "1px solid #00ff4144",
                            marginBottom: "2px",
                          }}
                        >
                          {entry}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                <div
                  style={{
                    fontSize: "0.68rem",
                    letterSpacing: "3px",
                    color: "#ffaa33",
                    marginBottom: "0.8rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <span>STUDIO EDITION</span>
                  <div style={{ flex: 1, height: "1px", background: "#ff990044" }} />
                  <span
                    style={{
                      fontSize: "0.6rem",
                      background: "#2d1a00",
                      border: "1px solid #ffaa33",
                      color: "#ffaa33",
                      padding: "2px 6px",
                      borderRadius: "1px",
                      letterSpacing: "2px",
                    }}
                  >
                    PRO
                  </span>
                </div>

                <div
                  style={{
                    background: "linear-gradient(135deg, #0d0d0d 0%, #0a0800 50%, #0d0d0d 100%)",
                    border: "1px solid #ff990044",
                    borderRadius: "4px",
                    padding: "0.75rem",
                  }}
                >
                  <div
                    style={{
                      textAlign: "center",
                      marginBottom: "0.75rem",
                      paddingBottom: "0.6rem",
                      borderBottom: "1px solid #ff990033",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "#ffaa33",
                        letterSpacing: "3px",
                        marginBottom: "0.3rem",
                      }}
                    >
                      SHAKE TO UNMUTE: STUDIO EDITION
                    </div>
                    <div
                      style={{
                        fontSize: "0.65rem",
                        color: "#d4d4d8",
                        letterSpacing: "1px",
                      }}
                    >
                      For professionals who demand more from their shaking experience
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "6px",
                      marginBottom: "0.75rem",
                    }}
                  >
                    {PRO_FEATURES.map((feat) => (
                      <div
                        key={feat.name}
                        style={{
                          background: "#0a0a0a",
                          border: "1px solid #ff990022",
                          borderRadius: "2px",
                          padding: "0.5rem",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "0.65rem",
                            color: "#ffaa33",
                            letterSpacing: "1px",
                            marginBottom: "0.2rem",
                          }}
                        >
                          {feat.name}
                        </div>
                        <div
                          style={{
                            fontSize: "0.6rem",
                            color: "#d4d4d8",
                            lineHeight: "1.5",
                          }}
                        >
                          {feat.desc}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      textAlign: "center",
                      padding: "0.5rem",
                      border: "1px solid #ff990033",
                      borderRadius: "2px",
                      background: "#120d00",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "1rem",
                        color: "#ffaa33",
                        fontFamily: "monospace",
                        marginBottom: "0.2rem",
                      }}
                    >
                      $69.420<span style={{ fontSize: "0.65rem", color: "#d4d4d8" }}>/mo</span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.6rem",
                        color: "#d4d4d8",
                        letterSpacing: "1px",
                        marginBottom: "0.4rem",
                      }}
                    >
                      BILLED ANNUALLY IN SHAKE-COIN (NOT A REAL CURRENCY)
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        showEasterEgg(
                          "Nice try. The free version already does nothing — imagine what the paid version doesn't do."
                        )
                      }
                      style={{
                        background: "transparent",
                        border: "1px solid #ffaa33",
                        color: "#ffaa33",
                        fontFamily: "monospace",
                        fontSize: "0.68rem",
                        padding: "0.5rem 1.5rem",
                        minHeight: "44px",
                        cursor: "pointer",
                        letterSpacing: "3px",
                        transition: "all 0.2s",
                      }}
                    >
                      UPGRADE NOW
                    </button>
                  </div>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="App sections"
                style={{
                  display: "flex",
                  gap: "0.3rem",
                  marginBottom: "1rem",
                  borderBottom: "1px solid #00ff4133",
                  paddingBottom: "0.5rem",
                }}
              >
                {(
                  [
                    { id: "main", label: "STATS" },
                    { id: "scores", label: "SCORES" },
                    { id: "challenges", label: "CHALLENGES" },
                    { id: "share", label: "SHARE" },
                  ] as const
                ).map((tab) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      flex: 1,
                      background: activeTab === tab.id ? "#00ff4118" : "transparent",
                      border: `1px solid ${activeTab === tab.id ? "#00ff41" : "#00ff4155"}`,
                      color: activeTab === tab.id ? "#00ff41" : "#38d968",
                      fontFamily: "monospace",
                      fontSize: "0.68rem",
                      padding: "0.5rem 0.3rem",
                      minHeight: "44px",
                      cursor: "pointer",
                      letterSpacing: "2px",
                      transition: "all 0.2s",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div style={{ marginBottom: "1.5rem" }}>
                {activeTab === "main" && (
                  <motion.div key="main" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <Achievements
                      achievements={appData.achievements}
                      recentUnlock={recentUnlock}
                    />
                  </motion.div>
                )}
                {activeTab === "scores" && (
                  <motion.div key="scores" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <Leaderboard stats={appData.stats} />
                  </motion.div>
                )}
                {activeTab === "challenges" && (
                  <motion.div key="challenges" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <Challenges
                      challenges={appData.challenges}
                      onActivate={activateChallenge}
                    />
                  </motion.div>
                )}
                {activeTab === "share" && (
                  <motion.div key="share" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <ShareCard
                      stats={appData.stats}
                      achievements={appData.achievements}
                    />
                  </motion.div>
                )}
              </div>
            </div>
          )}
        </main>

        <footer
          style={{
            borderTop: "1px solid #00ff4144",
            paddingTop: "1.5rem",
            marginTop: "2rem",
            textAlign: "center",
            fontSize: "0.7rem",
            color: "#38d968",
            letterSpacing: "1.5px",
            lineHeight: "2",
          }}
        >
          <div>
            SHAKE TO UNMUTE IS NOT RESPONSIBLE FOR BROKEN PHONES, SPRAINED WRISTS, OR NOISE COMPLAINTS
          </div>
          <div>
            BUILT BY ARNOLD WENDER -- WE COULD HAVE USED A SLIDER. WE CHOSE CHAOS.
          </div>
          <div style={{ color: "#ff8585", marginTop: "0.3rem" }}>
            HTTP 418 -- VOLUME KNOBS ARE TEAPOTS TOO
          </div>
          <nav
            aria-label="Legal"
            style={{
              marginTop: "0.75rem",
              display: "flex",
              justifyContent: "center",
              gap: "1.5rem",
              flexWrap: "wrap",
            }}
          >
            <a
              href="/impressum/"
              style={{
                color: "#00ff41",
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                minHeight: "44px",
                padding: "0 0.25rem",
              }}
            >
              Impressum
            </a>
            <a
              href="/datenschutz/"
              style={{
                color: "#00ff41",
                textDecoration: "underline",
                display: "inline-flex",
                alignItems: "center",
                minHeight: "44px",
                padding: "0 0.25rem",
              }}
            >
              Datenschutz
            </a>
          </nav>
        </footer>
      </div>
    </div>
  );
}
