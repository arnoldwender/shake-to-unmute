/**
 * Calibration Wizard — multi-step fake calibration process.
 * Styled like a real audio interface setup with progress rings,
 * humorous shake instructions, and a fake frequency response curve.
 * Every step does absolutely nothing useful.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

/* Calibration steps with absurd instructions */
const STEPS = [
  {
    id: "lr-balance",
    title: "LEFT-RIGHT BALANCE",
    instruction: "Shake in a circular motion to calibrate left-right balance",
    detail: "Maintain a steady orbit. Your phone is now a centrifuge.",
    duration: 4000,
    icon: "L/R",
  },
  {
    id: "bass",
    title: "BASS RESPONSE",
    instruction: "Shake vertically to set bass response",
    detail: "The harder you shake down, the deeper the bass. Physics.",
    duration: 4000,
    icon: "LF",
  },
  {
    id: "spider",
    title: "EMERGENCY BOOST",
    instruction: "Shake as if you saw a spider",
    detail: "Calibrates emergency volume boost. Arachnophobia required.",
    duration: 3500,
    icon: "EM",
  },
  {
    id: "warmth",
    title: "ANALOG WARMTH",
    instruction: "Gently rock your device like a baby",
    detail: "Activates the virtual tube saturation emulation circuit.",
    duration: 3500,
    icon: "TU",
  },
  {
    id: "stereo",
    title: "STEREO IMAGE",
    instruction: "Rotate your phone 360 degrees slowly",
    detail: "Mapping spatial audio field. Try not to drop it.",
    duration: 5000,
    icon: "ST",
  },
];

/* Fake frequency response data points for the final chart */
function generateFreqResponse(): { freq: number; db: number }[] {
  const freqs = [20, 30, 50, 80, 100, 200, 500, 1000, 2000, 5000, 8000, 10000, 16000, 20000];
  return freqs.map((freq) => ({
    freq,
    db: Math.random() * 6 - 3 + Math.sin(Math.log10(freq) * 2) * 2,
  }));
}

interface Props {
  /** Current shake intensity to use as "progress" during calibration */
  shakeIntensity: number;
  /** Whether device is actively shaking */
  isShaking: boolean;
  /** Callback when wizard is closed */
  onClose: () => void;
}

/* Circular progress ring SVG component */
function ProgressRing({ progress, size = 80, color = "#00ff41" }: { progress: number; size?: number; color?: string }) {
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
      {/* Background ring */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#ffffff08"
        strokeWidth="3"
      />
      {/* Progress ring */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.2s ease-out", filter: `drop-shadow(0 0 4px ${color}66)` }}
      />
    </svg>
  );
}

export function CalibrationWizard({ shakeIntensity, isShaking, onClose }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const [stepProgress, setStepProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [stepComplete, setStepComplete] = useState(false);
  const [freqResponse, setFreqResponse] = useState<{ freq: number; db: number }[]>([]);
  const progressRef = useRef(0);
  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* Accumulate progress while shaking during active step */
  useEffect(() => {
    if (completed || stepComplete) return;

    stepTimerRef.current = setInterval(() => {
      if (isShaking && shakeIntensity > 15) {
        /* Progress rate scales with shake intensity */
        const increment = (shakeIntensity / 100) * 3;
        progressRef.current = Math.min(100, progressRef.current + increment);
        setStepProgress(progressRef.current);

        if (progressRef.current >= 100) {
          setStepComplete(true);
        }
      } else {
        /* Slight decay when not shaking — encourages continuous shaking */
        progressRef.current = Math.max(0, progressRef.current - 0.3);
        setStepProgress(progressRef.current);
      }
    }, 60);

    return () => {
      if (stepTimerRef.current) clearInterval(stepTimerRef.current);
    };
  }, [shakeIntensity, isShaking, completed, stepComplete, currentStep]);

  /* Advance to next step after brief success animation */
  useEffect(() => {
    if (!stepComplete) return;

    const timeout = setTimeout(() => {
      if (currentStep < STEPS.length - 1) {
        setCurrentStep((s) => s + 1);
        setStepProgress(0);
        progressRef.current = 0;
        setStepComplete(false);
      } else {
        /* All steps done — show results */
        setCompleted(true);
        setFreqResponse(generateFreqResponse());
      }
    }, 1200);

    return () => clearTimeout(timeout);
  }, [stepComplete, currentStep]);

  const step = STEPS[currentStep];

  /* Render the fake frequency response chart via SVG */
  const renderFreqChart = useCallback(() => {
    if (freqResponse.length === 0) return null;

    const W = 320;
    const H = 120;
    const padding = { top: 15, bottom: 20, left: 30, right: 10 };
    const plotW = W - padding.left - padding.right;
    const plotH = H - padding.top - padding.bottom;

    /* Logarithmic x-axis mapping (20Hz to 20kHz) */
    const minFreq = Math.log10(20);
    const maxFreq = Math.log10(20000);
    const freqToX = (f: number) => padding.left + ((Math.log10(f) - minFreq) / (maxFreq - minFreq)) * plotW;

    /* dB y-axis mapping (-6 to +6) */
    const dbToY = (db: number) => padding.top + ((6 - db) / 12) * plotH;

    /* Build path */
    const points = freqResponse.map((p) => `${freqToX(p.freq)},${dbToY(p.db)}`);
    const pathD = `M ${points.join(" L ")}`;

    return (
      <svg width={W} height={H} style={{ display: "block", margin: "0 auto" }} aria-hidden="true">
        {/* Grid */}
        {[-6, -3, 0, 3, 6].map((db) => (
          <g key={db}>
            <line x1={padding.left} y1={dbToY(db)} x2={W - padding.right} y2={dbToY(db)}
              stroke="#ffffff08" strokeWidth="0.5" />
            <text x={padding.left - 4} y={dbToY(db) + 3}
              fill="#ffffff33" fontSize="7" textAnchor="end" fontFamily="monospace">
              {db > 0 ? "+" : ""}{db}
            </text>
          </g>
        ))}
        {[20, 100, 1000, 10000, 20000].map((f) => (
          <g key={f}>
            <line x1={freqToX(f)} y1={padding.top} x2={freqToX(f)} y2={H - padding.bottom}
              stroke="#ffffff08" strokeWidth="0.5" />
            <text x={freqToX(f)} y={H - 5}
              fill="#ffffff33" fontSize="7" textAnchor="middle" fontFamily="monospace">
              {f >= 1000 ? `${f / 1000}k` : f}
            </text>
          </g>
        ))}
        {/* 0dB reference */}
        <line x1={padding.left} y1={dbToY(0)} x2={W - padding.right} y2={dbToY(0)}
          stroke="#00ff4122" strokeWidth="1" />
        {/* Frequency response curve */}
        <path d={pathD} fill="none" stroke="#00ff41" strokeWidth="2"
          filter="url(#glow)" />
        {/* Glow filter */}
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* Data points */}
        {freqResponse.map((p, i) => (
          <circle key={i} cx={freqToX(p.freq)} cy={dbToY(p.db)} r="2.5"
            fill="#00ff41" opacity="0.8" />
        ))}
      </svg>
    );
  }, [freqResponse]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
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
        <span>CALIBRATION</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
        <button
          onClick={onClose}
          style={{
            background: "transparent",
            border: "1px solid #ff000022",
            color: "#ff000066",
            fontFamily: "monospace",
            fontSize: "0.4rem",
            padding: "2px 8px",
            cursor: "pointer",
            letterSpacing: "1px",
          }}
        >
          CLOSE
        </button>
      </div>

      {!completed ? (
        /* Active calibration step */
        <div style={{
          background: "linear-gradient(180deg, #0d0d0d 0%, #0a0a0a 100%)",
          border: "1px solid #00ff4115",
          borderRadius: "4px",
          padding: "1.5rem 1rem",
          textAlign: "center",
        }}>
          {/* Step counter */}
          <div style={{
            fontSize: "0.42rem",
            letterSpacing: "3px",
            color: "#00ff4133",
            marginBottom: "1rem",
          }}>
            STEP {currentStep + 1} OF {STEPS.length}
          </div>

          {/* Progress ring with step icon */}
          <div style={{ position: "relative", display: "inline-block", marginBottom: "1rem" }}>
            <ProgressRing
              progress={stepProgress}
              size={100}
              color={stepComplete ? "#00ff41" : "#00ff4188"}
            />
            <div style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%) rotate(0deg)",
              fontSize: "1.2rem",
              fontFamily: "monospace",
              color: stepComplete ? "#00ff41" : "#00ff4188",
              letterSpacing: "2px",
            }}>
              {stepComplete ? "OK" : step.icon}
            </div>
          </div>

          {/* Step title */}
          <div style={{
            fontSize: "0.75rem",
            color: "#00ff41",
            letterSpacing: "3px",
            marginBottom: "0.5rem",
          }}>
            {step.title}
          </div>

          {/* Instruction */}
          <AnimatePresence mode="wait">
            <motion.div
              key={step.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              style={{
                fontSize: "0.62rem",
                color: "#00ff4188",
                letterSpacing: "1px",
                lineHeight: "1.8",
                marginBottom: "0.3rem",
              }}
            >
              {step.instruction}
            </motion.div>
          </AnimatePresence>
          <div style={{
            fontSize: "0.48rem",
            color: "#00ff4144",
            letterSpacing: "1px",
          }}>
            {step.detail}
          </div>

          {/* Success animation */}
          <AnimatePresence>
            {stepComplete && (
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  marginTop: "1rem",
                  fontSize: "0.55rem",
                  color: "#00ff41",
                  letterSpacing: "3px",
                }}
              >
                CALIBRATED
              </motion.div>
            )}
          </AnimatePresence>

          {/* Overall progress dots */}
          <div style={{
            display: "flex",
            justifyContent: "center",
            gap: "8px",
            marginTop: "1.2rem",
          }}>
            {STEPS.map((_, i) => (
              <div key={i} style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: i < currentStep || (i === currentStep && stepComplete)
                  ? "#00ff41"
                  : i === currentStep
                  ? "#00ff4155"
                  : "#ffffff11",
                transition: "background 0.3s",
                boxShadow: i < currentStep ? "0 0 6px #00ff4144" : "none",
              }} />
            ))}
          </div>
        </div>
      ) : (
        /* Calibration complete — show fake results */
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: "linear-gradient(180deg, #0d0d0d 0%, #0a0a0a 100%)",
            border: "1px solid #00ff4115",
            borderRadius: "4px",
            padding: "1rem",
          }}
        >
          <div style={{
            textAlign: "center",
            fontSize: "0.7rem",
            color: "#00ff41",
            letterSpacing: "3px",
            marginBottom: "0.8rem",
          }}>
            CALIBRATION COMPLETE
          </div>

          {/* Fake frequency response chart */}
          <div style={{
            background: "#050805",
            border: "1px solid #00ff4110",
            borderRadius: "2px",
            padding: "0.5rem 0.25rem",
            marginBottom: "0.75rem",
          }}>
            <div style={{
              fontSize: "0.4rem",
              color: "#00ff4144",
              letterSpacing: "2px",
              textAlign: "center",
              marginBottom: "0.3rem",
            }}>
              FREQUENCY RESPONSE (Hz)
            </div>
            {renderFreqChart()}
          </div>

          {/* Fake calibration stats */}
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "0.35rem",
            marginBottom: "0.75rem",
          }}>
            {[
              { label: "L/R BALANCE", value: "0.02dB" },
              { label: "BASS EXTENSION", value: "18Hz" },
              { label: "THD+N", value: "0.003%" },
              { label: "PHASE COHERENCE", value: "99.7%" },
              { label: "STEREO WIDTH", value: "178deg" },
              { label: "SHAKE RATING", value: "A+" },
            ].map((stat) => (
              <div key={stat.label} style={{
                border: "1px solid #00ff4112",
                padding: "0.35rem",
                background: "#00ff4106",
                textAlign: "center",
              }}>
                <div style={{ fontSize: "0.38rem", color: "#00ff4155", letterSpacing: "1px", marginBottom: "2px" }}>
                  {stat.label}
                </div>
                <div style={{ fontSize: "0.65rem", color: "#00ff41", fontFamily: "monospace" }}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div style={{
            textAlign: "center",
            fontSize: "0.45rem",
            color: "#00ff4133",
            letterSpacing: "2px",
            lineHeight: "1.8",
          }}>
            YOUR DEVICE HAS BEEN CALIBRATED TO INDUSTRY STANDARDS
            <br />
            (NONE OF THIS DATA IS REAL)
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
