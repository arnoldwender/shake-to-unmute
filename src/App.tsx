/**
 * Shake To Unmute — The only volume control that requires physical effort.
 * A viral parody app with shake detection, audio synthesis, challenges,
 * achievements, leaderboard, and desktop mouse-shake fallback.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";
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
import {
  loadData,
  saveData,
  type AppData,
  type Achievement,
} from "./lib/storage";

/* ── Fake Changelog Entries ─────────────────────────────── */

const CHANGELOG_ENTRIES = [
  { version: "6.6.7", date: "2026-04-05", entries: [
    "Added OSHA compliance warnings for excessive shaking",
    "Volume no longer resets when answering a phone call (finally)",
    "Fixed bug where phone entered orbit at 100% volume",
    "Added seismograph integration for California users",
  ]},
  { version: "6.6.6", date: "2026-03-28", entries: [
    "Introduced professional mixing console (you're welcome)",
    "Session Wrapped stats now track calories (spoiler: it's 3)",
    "Added desktop mouse-shake fallback for office workers",
    "Removed slider. Sliders are for cowards.",
  ]},
  { version: "6.5.0", date: "2026-03-15", entries: [
    "Shake algorithm now 40% more judgmental",
    "Added neighbor notification system at 80% volume",
    "Fixed accelerometer reading that counted sneezes as shakes",
    "Legal disclaimer updated per wrist injury lawsuits",
  ]},
];

/* ── Pro Tier Features ──────────────────────────────────── */

const PRO_FEATURES = [
  { name: "MIDI Shake Controller Support", desc: "Connect your professional shake controller via MIDI. Supports up to 16 channels of simultaneous shaking." },
  { name: "7.1 Surround Shaking", desc: "Directional shake detection maps to 7.1 surround channels. Shake left for left speaker. Physics." },
  { name: "AI Shake Prediction", desc: "Machine learning predicts your next shake 0.3ms before it happens. Volume adjusts preemptively." },
  { name: "Haptic Feedback Pro", desc: "Your phone shakes back. An endless feedback loop of mutual shaking respect." },
  { name: "Cloud Shake Sync", desc: "Sync your shake sessions across devices. Start shaking on phone, continue on tablet, finish on fridge." },
  { name: "Shake-to-MIDI Export", desc: "Export your shake patterns as MIDI files. Your flailing is now a drum track." },
];

/* ── Constants ───────────────────────────────────────────── */

const GLITCH_CHARS = "!@#$%^&*[]|/?";
function glitchText(text: string, intensity: number) {
  return text
    .split("")
    .map((c) =>
      Math.random() < intensity
        ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
        : c
    )
    .join("");
}

const MESSAGES = [
  "SHAKE TO INCREASE VOLUME",
  "HARDER. SHAKE HARDER.",
  "ARE YOU EVEN TRYING?",
  "SHAKE IT LIKE YOU MEAN IT",
  "YOUR ANCESTORS SHOOK HARDER",
  "PATHETIC. SHAKE MORE.",
  "ALMOST THERE. KEEP SHAKING.",
  "YOUR PHONE IS DISAPPOINTED",
  "TRY SPINNING WHILE SHAKING",
  "HAVE YOU CONSIDERED A CD PLAYER?",
  "MAXIMUM SHAKE ACHIEVED",
  "YOUR ARM IS TOO WEAK",
  "IS THAT ALL YOU'VE GOT?",
  "EVEN MY GRANDMA SHAKES HARDER",
  "YOUR WRIST IS FILING A COMPLAINT",
];

const DESKTOP_MESSAGES = [
  "SHAKE YOUR MOUSE LIKE YOU MEAN IT",
  "MOUSE DETECTED. SHAKE IT.",
  "DESKTOP MODE: VIOLENT MOUSE REQUIRED",
  "YOUR MOUSE IS NOT A DECORATION",
  "TRACKPAD USERS: GOOD LUCK",
  "MOUSE SHAKE INTENSITY: PATHETIC",
  "YOUR MOUSE DESERVES BETTER",
];

const VOLUME_LABELS = [
  { v: 0, label: "MUTED (shake to fix)" },
  { v: 10, label: "BARELY AUDIBLE" },
  { v: 20, label: "WHISPER MODE" },
  { v: 30, label: "LIBRARY SAFE" },
  { v: 40, label: "STILL TOO QUIET" },
  { v: 50, label: "MEDIUM (boring)" },
  { v: 60, label: "GETTING SOMEWHERE" },
  { v: 70, label: "NOW WE'RE TALKING" },
  { v: 80, label: "NEIGHBORS NOTIFIED" },
  { v: 90, label: "STRUCTURAL DAMAGE" },
  { v: 100, label: "MAXIMUM CHAOS" },
];

/* Volume decays by this amount per tick */
const DECAY_RATE = 1.5;
/* Decay tick interval in ms */
const DECAY_INTERVAL = 200;
/* Full decay time is computed dynamically per current volume — see decayTimeLeft */

/* ── Easter Egg Messages ─────────────────────────────────── */

const IDLE_MESSAGES = [
  "Still there? Your phone is getting cold.",
  "Hello? The volume won't shake itself.",
  "Your device misses you. Shake it.",
  "Idle detected. Deploying sadness.",
  "The silence is deafening. Literally.",
];

const THOUSAND_MESSAGES = [
  "Your phone is filing for worker's compensation.",
  "HR has been notified of your shaking habits.",
  "1000 shakes. Your chiropractor says thanks.",
];

/* ── Main App ────────────────────────────────────────────── */

export default function App() {
  /* Core state */
  const [volume, setVolume] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [message, setMessage] = useState(MESSAGES[0]);
  const [shakeCount, setShakeCount] = useState(0);
  const [permission, setPermission] = useState("unknown");
  const [shakeIntensity, setShakeIntensity] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [titleGlitch, setTitleGlitch] = useState("SHAKE TO UNMUTE");

  /* UI section visibility */
  const [activeTab, setActiveTab] = useState<"main" | "scores" | "challenges" | "share">("main");

  /* Persistent data (localStorage) */
  const [appData, setAppData] = useState<AppData>(() => loadData());

  /* Achievement unlock toast */
  const [recentUnlock, setRecentUnlock] = useState<Achievement | null>(null);
  const unlockTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Easter egg states */
  const [maxChaosFlash, setMaxChaosFlash] = useState(false);
  const [easterEggMsg, setEasterEggMsg] = useState<string | null>(null);
  const easterEggTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Timing refs for streak tracking and challenges */
  const volumeAboveZeroSince = useRef<number | null>(null);
  const volumeAt100Since = useRef<number | null>(null);
  const volumeAbove80Since = useRef<number | null>(null);
  const volumeAt50Since = useRef<number | null>(null);
  const lastIdleCheck = useRef(Date.now());
  const sessionStartTime = useRef(Date.now());
  const hasHitMax = useRef(false);

  /* Audio initialization flag */
  const audioStarted = useRef(false);

  /* Tracks previous accelerometer reading for delta calculation */
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0 });
  const shakeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* Desktop mouse shake hook — active when permission is granted */
  const mouseShake = useMouseShake(permission === "granted");

  /* Volume ref for decay interval access */
  const volumeRef = useRef(0);
  const shakingRef = useRef(false);

  /* Keep refs in sync */
  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { shakingRef.current = shaking; }, [shaking]);

  /* ── Title Glitch Effect ──────────────────────────────── */
  useEffect(() => {
    const base = "SHAKE TO UNMUTE";
    const iv = setInterval(() => {
      setTitleGlitch(glitchText(base, 0.15));
      setTimeout(() => setTitleGlitch(base), 120);
    }, 3500);
    return () => clearInterval(iv);
  }, []);

  /* ── Volume Decay ─────────────────────────────────────── */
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

  /* ── Audio Sync ───────────────────────────────────────── */
  useEffect(() => {
    if (permission === "granted" && volume > 0) {
      updateAudio(volume);
    }
  }, [volume, permission]);

  /* ── Idle Easter Egg ──────────────────────────────────── */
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
  }, [permission]);

  /* ── Streak & Challenge Tracking ──────────────────────── */
  useEffect(() => {
    if (permission !== "granted") return;

    const iv = setInterval(() => {
      const now = Date.now();
      const v = volumeRef.current;

      /* Track volume-above-zero streak */
      if (v > 0 && !volumeAboveZeroSince.current) {
        volumeAboveZeroSince.current = now;
      }
      if (v > 0 && volumeAboveZeroSince.current) {
        const streak = now - volumeAboveZeroSince.current;
        if (streak > appData.stats.longestStreakMs) {
          updateStats({ longestStreakMs: streak });
        }
      }

      /* Track 100% volume hold for DJ Mode achievement */
      if (v >= 99) {
        if (!volumeAt100Since.current) volumeAt100Since.current = now;
        if (now - volumeAt100Since.current >= 5000) {
          unlockAchievement("dj-mode");
        }
      } else {
        volumeAt100Since.current = null;
      }

      /* Track 80%+ hold for Noise Complaint challenge */
      if (v >= 80) {
        if (!volumeAbove80Since.current) volumeAbove80Since.current = now;
        const above80Duration = now - volumeAbove80Since.current;
        updateChallengeProgress("above-80", Math.min(100, (above80Duration / 15000) * 100));
        if (above80Duration >= 15000) {
          completeChallenge("above-80");
        }
      } else {
        volumeAbove80Since.current = null;
        /* Reset challenge progress if volume drops */
        const ch = appData.challenges.find((c) => c.id === "above-80");
        if (ch?.active && !ch.completed) {
          updateChallengeProgress("above-80", 0);
        }
      }

      /* Track 50% (+-5) hold for Steady Hand challenge */
      if (v >= 45 && v <= 55) {
        if (!volumeAt50Since.current) volumeAt50Since.current = now;
        const at50Duration = now - volumeAt50Since.current;
        updateChallengeProgress("hold-50", Math.min(100, (at50Duration / 10000) * 100));
        if (at50Duration >= 10000) {
          completeChallenge("hold-50");
        }
      } else {
        volumeAt50Since.current = null;
        const ch = appData.challenges.find((c) => c.id === "hold-50");
        if (ch?.active && !ch.completed) {
          updateChallengeProgress("hold-50", 0);
        }
      }

      /* Marathon achievement: 60 seconds of continuous volume */
      if (v > 0 && volumeAboveZeroSince.current && now - volumeAboveZeroSince.current >= 60000) {
        unlockAchievement("marathon");
      }
    }, 500);

    return () => clearInterval(iv);
  }, [permission, appData]);

  /* ── Confetti + Easter Egg on Max Volume ──────────────── */
  useEffect(() => {
    if (volume >= 99 && !hasHitMax.current) {
      hasHitMax.current = true;
      setMaxChaosFlash(true);
      setTimeout(() => setMaxChaosFlash(false), 600);

      /* Green confetti explosion */
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ["#00ff41", "#00cc33", "#33ff66", "#ff9900", "#ff0000"],
        gravity: 1.2,
      });

      showEasterEgg("MAXIMUM CHAOS ACHIEVED");
    }
    if (volume < 50) {
      hasHitMax.current = false;
    }
  }, [volume]);

  /* ── Helper Functions ─────────────────────────────────── */

  function showEasterEgg(msg: string) {
    setEasterEggMsg(msg);
    if (easterEggTimeout.current) clearTimeout(easterEggTimeout.current);
    easterEggTimeout.current = setTimeout(() => setEasterEggMsg(null), 3000);
  }

  function updateStats(partial: Partial<AppData["stats"]>) {
    setAppData((prev) => {
      const next = {
        ...prev,
        stats: { ...prev.stats, ...partial },
      };
      saveData(next);
      return next;
    });
  }

  const unlockAchievement = useCallback((id: string) => {
    setAppData((prev) => {
      const existing = prev.achievements.find((a) => a.id === id);
      if (!existing || existing.unlockedAt) return prev;

      const updated = {
        ...prev,
        achievements: prev.achievements.map((a) =>
          a.id === id ? { ...a, unlockedAt: Date.now() } : a
        ),
      };
      saveData(updated);

      /* Show toast */
      const unlocked = updated.achievements.find((a) => a.id === id)!;
      setRecentUnlock(unlocked);
      if (unlockTimeout.current) clearTimeout(unlockTimeout.current);
      unlockTimeout.current = setTimeout(() => setRecentUnlock(null), 3500);

      return updated;
    });
  }, []);

  function updateChallengeProgress(id: string, progress: number) {
    setAppData((prev) => {
      const ch = prev.challenges.find((c) => c.id === id);
      if (!ch || !ch.active || ch.completed) return prev;

      const updated = {
        ...prev,
        challenges: prev.challenges.map((c) =>
          c.id === id ? { ...c, progress } : c
        ),
      };
      saveData(updated);
      return updated;
    });
  }

  function completeChallenge(id: string) {
    setAppData((prev) => {
      const ch = prev.challenges.find((c) => c.id === id);
      if (!ch || !ch.active || ch.completed) return prev;

      const updated = {
        ...prev,
        challenges: prev.challenges.map((c) =>
          c.id === id
            ? { ...c, completed: true, completedAt: Date.now(), progress: 100 }
            : c
        ),
      };
      saveData(updated);

      /* Mini confetti for challenge completion */
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 },
        colors: ["#00ff41", "#00cc33"],
      });

      return updated;
    });
  }

  function activateChallenge(id: string) {
    setAppData((prev) => {
      /* Deactivate all other challenges, activate this one */
      const updated = {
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

    /* Reset tracking refs for challenge */
    volumeAbove80Since.current = null;
    volumeAt50Since.current = null;
    sessionStartTime.current = Date.now();
  }

  /* ── Handle a shake event (from device or mouse) ─────── */

  const processShake = useCallback(
    (intensity: number) => {
      if (!audioStarted.current) {
        initAudio();
        audioStarted.current = true;
      }

      lastIdleCheck.current = Date.now();

      setShakeIntensity(Math.min(100, intensity * 3));
      setShaking(true);
      setShakeCount((c) => {
        const next = c + 1;

        /* Check total-shake milestones for achievements */
        const totalNext = appData.stats.totalShakes + 1;
        if (totalNext >= 1) unlockAchievement("first-shake");
        if (totalNext >= 100) unlockAchievement("arm-day");
        if (totalNext >= 1000) {
          unlockAchievement("thousand");
          if (totalNext === 1000) {
            showEasterEgg(
              THOUSAND_MESSAGES[Math.floor(Math.random() * THOUSAND_MESSAGES.length)]
            );
          }
        }
        if (totalNext >= 5000) unlockAchievement("five-k");

        /* Update persistent stats */
        updateStats({
          totalShakes: totalNext,
          peakIntensity: Math.max(appData.stats.peakIntensity, Math.min(100, intensity * 3)),
        });

        return next;
      });

      const increase = Math.min(intensity * 0.8, 8);
      setVolume((v) => {
        const next = Math.min(100, v + increase);
        /* Track max volume */
        if (next > appData.stats.maxVolume) {
          updateStats({ maxVolume: next });
        }
        /* Achievement checks */
        if (next >= 50) unlockAchievement("half-century");
        if (next >= 90) unlockAchievement("loud-neighbor");
        if (next >= 99) unlockAchievement("earthquake");
        /* Session achievement */
        if (appData.stats.sessionsPlayed >= 10) unlockAchievement("persistent");

        return next;
      });

      /* Rotate messages */
      const allMessages = mouseShake.isDesktopMode
        ? [...MESSAGES, ...DESKTOP_MESSAGES]
        : MESSAGES;
      setMessage(allMessages[Math.floor(Math.random() * allMessages.length)]);

      setHistory((h) => [
        ...h.slice(-4),
        `+${increase.toFixed(1)} (${mouseShake.isDesktopMode ? "mouse" : "shake"} d=${intensity.toFixed(1)})`,
      ]);

      /* Track volume-above-zero start */
      if (!volumeAboveZeroSince.current) {
        volumeAboveZeroSince.current = Date.now();
      }

      /* Reset shake timeout */
      if (shakeTimeout.current) clearTimeout(shakeTimeout.current);
      shakeTimeout.current = setTimeout(() => {
        setShaking(false);
      }, 400);
    },
    [appData, mouseShake.isDesktopMode, unlockAchievement]
  );

  /* ── DeviceMotion Handler ─────────────────────────────── */

  const handleMotion = useCallback(
    (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc) return;
      const x = acc.x || 0;
      const y = acc.y || 0;
      const z = acc.z || 0;

      const prev = lastAccelRef.current;
      const dx = Math.abs(x - prev.x);
      const dy = Math.abs(y - prev.y);
      const dz = Math.abs(z - prev.z);
      const intensity = dx + dy + dz;

      lastAccelRef.current = { x, y, z };

      if (intensity > 8) {
        processShake(intensity);
      }
    },
    [processShake]
  );

  /* ── Mouse Shake Integration ──────────────────────────── */
  useEffect(() => {
    if (!mouseShake.isDesktopMode || permission !== "granted") return;
    if (mouseShake.isShaking && mouseShake.intensity > 25) {
      processShake(mouseShake.intensity / 5);
    }
    setShakeIntensity(mouseShake.intensity);
  }, [mouseShake.isShaking, mouseShake.intensity, mouseShake.isDesktopMode, permission, processShake]);

  /* ── Permission Request ───────────────────────────────── */

  function requestPermission() {
    /* Initialize audio on user gesture (required by browsers) */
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
      /* On desktop or devices without permission API, start listening anyway */
      if (typeof DeviceMotionEvent !== "undefined") {
        window.addEventListener("devicemotion", handleMotion);
      }
    }
  }

  /* ── Computed Values ──────────────────────────────────── */

  const volumeLabel = VOLUME_LABELS.reduce(
    (acc, cur) => (volume >= cur.v ? cur : acc),
    VOLUME_LABELS[0]
  );

  /* Time until volume decays to zero from current level */
  const decayTimeLeft =
    volume > 0
      ? Math.ceil((volume / DECAY_RATE) * (DECAY_INTERVAL / 1000))
      : 0;

  /* Global counter display — simulated */
  const globalShaken = appData.stats.globalDevicesShaken.toLocaleString();
  const globalSore = Math.floor(appData.stats.globalDevicesShaken * 0.73).toLocaleString();

  /* ── Render ───────────────────────────────────────────── */

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#000",
        color: "#00ff41",
        fontFamily: "monospace",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes scandown { 0%{top:-5%} 100%{top:105%} }
        @keyframes shake { 0%,100%{transform:rotate(0deg)} 25%{transform:rotate(-5deg)} 75%{transform:rotate(5deg)} }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
        @keyframes flashBg { 0%{background:#00ff41} 50%{background:#ff0000} 100%{background:#000} }
        .shaking { animation: shake 0.08s infinite; }
        .pulsing { animation: pulse 0.5s infinite; }
        .flash-screen { animation: flashBg 0.6s ease-out; }
        button:hover { opacity: 0.85; }
        button:active { transform: scale(0.98); }
      `}</style>

      {/* CRT scan lines overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background:
            "repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,65,0.015) 2px,rgba(0,255,65,0.015) 4px)",
          pointerEvents: "none",
          zIndex: 9999,
        }}
      />
      {/* CRT vignette overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          background:
            "radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,0.7) 100%)",
          pointerEvents: "none",
          zIndex: 9998,
        }}
      />
      {/* CRT scan line animation */}
      <div
        style={{
          position: "fixed",
          left: 0,
          right: 0,
          height: "2px",
          background: "rgba(0,255,65,0.06)",
          animation: "scandown 7s linear infinite",
          zIndex: 9997,
          pointerEvents: "none",
        }}
      />

      {/* Max chaos screen flash */}
      {maxChaosFlash && (
        <div
          className="flash-screen"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9996,
            pointerEvents: "none",
          }}
        />
      )}

      {/* Desktop mouse trail particles */}
      {mouseShake.isDesktopMode && permission === "granted" && (
        <MouseTrail trail={mouseShake.trail} intensity={mouseShake.intensity} />
      )}

      {/* Easter egg overlay message */}
      <AnimatePresence>
        {easterEggMsg && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            style={{
              position: "fixed",
              top: "15%",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 10000,
              background: "#000000ee",
              border: "2px solid #ff0000",
              padding: "1rem 2rem",
              fontSize: "clamp(0.8rem, 3vw, 1.2rem)",
              color: "#ff0000",
              textAlign: "center",
              letterSpacing: "3px",
              textShadow: "0 0 20px #ff0000",
              pointerEvents: "none",
              whiteSpace: "nowrap",
            }}
          >
            {easterEggMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "2rem 1.5rem" }}>
        {/* ── Header ────────────────────────────────────── */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "2rem",
            borderBottom: "1px solid #00ff4133",
            paddingBottom: "1.5rem",
          }}
        >
          <div
            style={{
              fontSize: "0.6rem",
              letterSpacing: "6px",
              color: "#00ff4155",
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
              textShadow: "0 0 20px #00ff41, 0 0 40px #00ff41",
            }}
          >
            {titleGlitch}
          </motion.h1>
          <div
            style={{
              fontSize: "0.68rem",
              color: "#00ff4188",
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
              gap: "1.5rem",
              fontSize: "0.55rem",
              color: "#00ff4444",
              flexWrap: "wrap",
            }}
          >
            <span>ARM DAY CERTIFIED</span>
            <span>GYROSCOPE POWERED</span>
            <span>NEIGHBORS WARNED</span>
            <span>FITT'S LAW BROKEN</span>
          </div>

          {/* Global counter */}
          <div
            style={{
              marginTop: "0.8rem",
              fontSize: "0.52rem",
              letterSpacing: "2px",
              color: "#00ff4133",
            }}
          >
            {globalShaken} DEVICES SHAKEN -- {globalSore} ARMS SORE
          </div>
        </div>

        {/* ── Permission Gate ───────────────────────────── */}
        {permission === "unknown" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ textAlign: "center", padding: "2rem 0" }}
          >
            <motion.div
              animate={{ rotate: [0, -5, 5, -5, 0] }}
              transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
              style={{ fontSize: "4rem", marginBottom: "1rem" }}
            >
              📱
            </motion.div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "#00ff4188",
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
              <span style={{ color: "#ff990088" }}>
                No {mouseShake.isDesktopMode ? "mouse shaking" : "motion"} = no audio. This is a feature, not a bug.
              </span>
            </div>
            <motion.button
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
            style={{
              textAlign: "center",
              padding: "2rem",
              border: "1px solid #ff000033",
              color: "#ff000088",
              fontSize: "0.75rem",
              lineHeight: "1.8",
            }}
          >
            MOTION ACCESS DENIED
            <br />
            <span style={{ fontSize: "0.62rem", opacity: 0.6 }}>
              You have chosen silence. A valid life choice.
            </span>
          </div>
        )}

        {/* ── Main App Content ──────────────────────────── */}
        {permission === "granted" && (
          <div>
            {/* Volume Display */}
            <motion.div
              style={{ textAlign: "center", marginBottom: "1.5rem" }}
            >
              <motion.div
                className={shaking ? "shaking" : ""}
                animate={{
                  scale: shaking ? [1, 1.05, 1] : 1,
                  textShadow: `0 0 ${30 + volume * 0.5}px ${
                    volume > 80 ? "#ff0000" : volume > 50 ? "#ff9900" : "#00ff41"
                  }`,
                }}
                transition={{ duration: 0.1 }}
                style={{
                  fontSize: "6rem",
                  fontFamily: "monospace",
                  letterSpacing: "-4px",
                  color:
                    volume > 80
                      ? "#ff0000"
                      : volume > 50
                      ? "#ff9900"
                      : "#00ff41",
                  lineHeight: 1,
                }}
              >
                {Math.round(volume)}
              </motion.div>
              <div
                style={{
                  fontSize: "0.62rem",
                  color: "#00ff4166",
                  letterSpacing: "3px",
                  marginTop: "0.25rem",
                }}
              >
                {volumeLabel.label}
              </div>

              {/* Decay timer */}
              {volume > 0 && !shaking && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{
                    fontSize: "0.55rem",
                    color: "#ff000066",
                    letterSpacing: "2px",
                    marginTop: "0.4rem",
                  }}
                >
                  DECAY IN {decayTimeLeft}s
                </motion.div>
              )}
            </motion.div>

            {/* Volume Bar */}
            <div style={{ marginBottom: "1.5rem" }}>
              <VolumeBar volume={volume} />
            </div>

            {/* Shake Intensity Meter */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  fontSize: "0.58rem",
                  letterSpacing: "3px",
                  color: "#00ff4166",
                  marginBottom: "0.4rem",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>
                  {mouseShake.isDesktopMode ? "MOUSE" : "SHAKE"} INTENSITY: {Math.round(shakeIntensity)}%
                </span>
                <span style={{ color: "#00ff4133" }}>
                  {mouseShake.isDesktopMode ? "DESKTOP MODE" : "MOBILE MODE"}
                </span>
              </div>
              <div style={{ height: "6px", background: "#00ff4111", borderRadius: "3px", overflow: "hidden" }}>
                <motion.div
                  animate={{ width: `${shakeIntensity}%` }}
                  transition={{ duration: 0.1 }}
                  style={{
                    height: "100%",
                    background:
                      shakeIntensity > 80
                        ? "#ff0000"
                        : shakeIntensity > 50
                        ? "#ff9900"
                        : "#00ff41",
                    boxShadow: `0 0 10px ${
                      shakeIntensity > 80
                        ? "#ff0000"
                        : shakeIntensity > 50
                        ? "#ff9900"
                        : "#00ff41"
                    }`,
                    borderRadius: "3px",
                  }}
                />
              </div>
            </div>

            {/* Status Message */}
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
                  color: shaking ? "#ff9900" : "#00ff4166",
                  textShadow: shaking ? "0 0 10px #ff9900" : "0 0 0px transparent",
                }}
                style={{
                  fontSize: "0.8rem",
                  letterSpacing: "2px",
                }}
              >
                {message}
              </motion.div>
            </div>

            {/* Stats Grid */}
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
                  animate={{
                    borderColor: shaking ? "#00ff4133" : "#00ff4122",
                  }}
                  style={{
                    border: "1px solid #00ff4122",
                    padding: "0.6rem 0.75rem",
                    background: "#00ff4108",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.52rem",
                      letterSpacing: "2px",
                      color: "#00ff4166",
                      marginBottom: "0.2rem",
                    }}
                  >
                    {s.label}
                  </div>
                  <div style={{ fontSize: "0.82rem", color: "#00ff41" }}>
                    {s.value}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Shake Log */}
            <AnimatePresence>
              {history.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ marginBottom: "1.5rem" }}
                >
                  <div
                    style={{
                      fontSize: "0.55rem",
                      letterSpacing: "3px",
                      color: "#00ff4155",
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
                        fontSize: "0.62rem",
                        color: "#00ff4177",
                        lineHeight: "1.8",
                      }}
                    >
                      {">"} {h}
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Decay Warning */}
            {volume > 0 && !shaking && (
              <div
                style={{
                  textAlign: "center",
                  fontSize: "0.6rem",
                  color: "#ff000066",
                  letterSpacing: "2px",
                  animation: "blink 1s infinite",
                  marginBottom: "1.5rem",
                }}
              >
                WARNING: VOLUME DECAYING -- KEEP SHAKING TO MAINTAIN
              </div>
            )}

            {/* ── Calm Mode ─────────────────────────────── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <CalmMode />
            </div>

            {/* ── Audio Mixer — DAW-style mixing console ── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <AudioMixer
                shakeIntensity={shakeIntensity}
                volume={volume}
                isShaking={shaking}
              />
            </div>

            {/* ── Session Wrapped Stats ─────────────────── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <SessionStats
                sessionShakes={shakeCount}
                peakIntensity={appData.stats.peakIntensity}
                isShaking={shaking}
              />
            </div>

            {/* ── Fake Changelog ────────────────────────── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{
                fontSize: "0.58rem",
                letterSpacing: "3px",
                color: "#00ff4155",
                marginBottom: "0.8rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}>
                <span>CHANGELOG</span>
                <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
              </div>

              <div style={{
                background: "#0a0a0a",
                border: "1px solid #ffffff0a",
                borderRadius: "2px",
                padding: "0.75rem",
              }}>
                {CHANGELOG_ENTRIES.map((release) => (
                  <div key={release.version} style={{ marginBottom: "0.75rem" }}>
                    {/* Version header */}
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.4rem",
                    }}>
                      <span style={{
                        fontSize: "0.5rem",
                        color: "#00ff41",
                        letterSpacing: "2px",
                        fontFamily: "monospace",
                      }}>
                        v{release.version}
                      </span>
                      <span style={{
                        fontSize: "0.38rem",
                        color: "#ffffff22",
                        letterSpacing: "1px",
                      }}>
                        {release.date}
                      </span>
                    </div>
                    {/* Entries */}
                    {release.entries.map((entry, j) => (
                      <div key={j} style={{
                        fontSize: "0.42rem",
                        color: "#ffffff44",
                        lineHeight: "1.8",
                        paddingLeft: "0.5rem",
                        borderLeft: "1px solid #00ff4115",
                        marginBottom: "2px",
                      }}>
                        {entry}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* ── Pro Tier Upsell — Studio Edition ──────── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{
                fontSize: "0.58rem",
                letterSpacing: "3px",
                color: "#ff990055",
                marginBottom: "0.8rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}>
                <span>STUDIO EDITION</span>
                <div style={{ flex: 1, height: "1px", background: "#ff990022" }} />
                <span style={{
                  fontSize: "0.38rem",
                  background: "#ff990022",
                  color: "#ff9900",
                  padding: "2px 6px",
                  borderRadius: "1px",
                  letterSpacing: "2px",
                }}>PRO</span>
              </div>

              <div style={{
                background: "linear-gradient(135deg, #0d0d0d 0%, #0a0800 50%, #0d0d0d 100%)",
                border: "1px solid #ff990015",
                borderRadius: "4px",
                padding: "0.75rem",
              }}>
                {/* Pro tier header */}
                <div style={{
                  textAlign: "center",
                  marginBottom: "0.75rem",
                  paddingBottom: "0.6rem",
                  borderBottom: "1px solid #ff990012",
                }}>
                  <div style={{
                    fontSize: "0.7rem",
                    color: "#ff9900",
                    letterSpacing: "3px",
                    marginBottom: "0.3rem",
                    textShadow: "0 0 10px #ff990033",
                  }}>
                    SHAKE TO UNMUTE: STUDIO EDITION
                  </div>
                  <div style={{
                    fontSize: "0.42rem",
                    color: "#ff990044",
                    letterSpacing: "1px",
                  }}>
                    For professionals who demand more from their shaking experience
                  </div>
                </div>

                {/* Feature grid */}
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px",
                  marginBottom: "0.75rem",
                }}>
                  {PRO_FEATURES.map((feat) => (
                    <div key={feat.name} style={{
                      background: "#ffffff04",
                      border: "1px solid #ff990008",
                      borderRadius: "2px",
                      padding: "0.5rem",
                    }}>
                      <div style={{
                        fontSize: "0.4rem",
                        color: "#ff990088",
                        letterSpacing: "1px",
                        marginBottom: "0.2rem",
                      }}>
                        {feat.name}
                      </div>
                      <div style={{
                        fontSize: "0.35rem",
                        color: "#ffffff33",
                        lineHeight: "1.5",
                      }}>
                        {feat.desc}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Fake pricing */}
                <div style={{
                  textAlign: "center",
                  padding: "0.5rem",
                  border: "1px solid #ff990018",
                  borderRadius: "2px",
                  background: "#ff990008",
                }}>
                  <div style={{
                    fontSize: "1rem",
                    color: "#ff9900",
                    fontFamily: "monospace",
                    marginBottom: "0.2rem",
                  }}>
                    $69.420<span style={{ fontSize: "0.45rem", color: "#ff990066" }}>/mo</span>
                  </div>
                  <div style={{
                    fontSize: "0.38rem",
                    color: "#ff990044",
                    letterSpacing: "1px",
                    marginBottom: "0.4rem",
                  }}>
                    BILLED ANNUALLY IN SHAKE-COIN (NOT A REAL CURRENCY)
                  </div>
                  <button
                    onClick={() => alert("Nice try. The free version already does nothing — imagine what the paid version doesn't do.")}
                    style={{
                      background: "transparent",
                      border: "1px solid #ff990044",
                      color: "#ff9900",
                      fontFamily: "monospace",
                      fontSize: "0.5rem",
                      padding: "0.4rem 1.5rem",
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

            {/* ── Tab Navigation ────────────────────────── */}
            <div
              style={{
                display: "flex",
                gap: "0.3rem",
                marginBottom: "1rem",
                borderBottom: "1px solid #00ff4118",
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
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    flex: 1,
                    background:
                      activeTab === tab.id ? "#00ff4115" : "transparent",
                    border: `1px solid ${
                      activeTab === tab.id ? "#00ff4133" : "#00ff4111"
                    }`,
                    color:
                      activeTab === tab.id ? "#00ff41" : "#00ff4155",
                    fontFamily: "monospace",
                    fontSize: "0.55rem",
                    padding: "0.4rem 0.3rem",
                    cursor: "pointer",
                    letterSpacing: "2px",
                    transition: "all 0.2s",
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* ── Tab Content ───────────────────────────── */}
            <div style={{ marginBottom: "1.5rem" }}>
              <AnimatePresence mode="wait">
                {activeTab === "main" && (
                  <motion.div
                    key="main"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Achievements
                      achievements={appData.achievements}
                      recentUnlock={recentUnlock}
                    />
                  </motion.div>
                )}
                {activeTab === "scores" && (
                  <motion.div
                    key="scores"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Leaderboard stats={appData.stats} />
                  </motion.div>
                )}
                {activeTab === "challenges" && (
                  <motion.div
                    key="challenges"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <Challenges
                      challenges={appData.challenges}
                      onActivate={activateChallenge}
                    />
                  </motion.div>
                )}
                {activeTab === "share" && (
                  <motion.div
                    key="share"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <ShareCard
                      stats={appData.stats}
                      achievements={appData.achievements}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* ── Footer ──────────────────────────────────── */}
        <div
          style={{
            borderTop: "1px solid #00ff4122",
            paddingTop: "1.5rem",
            marginTop: "2rem",
            textAlign: "center",
            fontSize: "0.55rem",
            color: "#00ff4133",
            letterSpacing: "2px",
            lineHeight: "2.2",
          }}
        >
          <div>
            SHAKE TO UNMUTE IS NOT RESPONSIBLE FOR BROKEN PHONES, SPRAINED
            WRISTS, OR NOISE COMPLAINTS
          </div>
          <div>
            BUILT BY ARNOLD WENDER -- WE COULD HAVE USED A SLIDER. WE CHOSE
            CHAOS.
          </div>
          <div style={{ color: "#ff000022", marginTop: "0.3rem" }}>
            HTTP 418 -- VOLUME KNOBS ARE TEAPOTS TOO
          </div>
        </div>
      </div>
    </div>
  );
}
