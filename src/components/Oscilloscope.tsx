/**
 * Oscilloscope Visualization — real-time graph of accelerometer / shake data.
 * Renders X, Y, Z axis waveforms on a canvas styled like a real oscilloscope.
 * Maps shake intensity to decibels with proper dB scale, peak hold, and
 * a clipping warning indicator on very hard shakes.
 */

import { useEffect, useRef, useState, useCallback } from "react";

interface Props {
  /** Current shake intensity 0-100 */
  shakeIntensity: number;
  /** Whether device is actively shaking */
  isShaking: boolean;
  /** Current volume 0-100 */
  volume: number;
}

/* Convert linear intensity (0-100) to decibel scale */
function intensityToDb(intensity: number): number {
  if (intensity <= 0) return -60;
  /* Scale 0-100 to -60dB to +6dB range */
  return -60 + (intensity / 100) * 66;
}

/* Shake frequency classification based on shakes per interval */
function classifyShakeRate(rate: number): string {
  if (rate <= 0) return "SILENCE (the void stares back)";
  if (rate < 10) return "GENTLE BREEZE (is your phone even awake?)";
  if (rate < 25) return "LIGHT TREMOR (earthquake training)";
  if (rate < 40) return "MODERATE HEADBANGING";
  if (rate < 60) return "VIGOROUS AGITATION (HR notified)";
  if (rate < 80) return "SEISMIC ACTIVITY (neighbors concerned)";
  return "TECTONIC SHIFT (structural damage imminent)";
}

export function Oscilloscope({ shakeIntensity, isShaking, volume }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /* Ring buffer for waveform history — stores last N samples per axis */
  const historyRef = useRef<{ x: number[]; y: number[]; z: number[] }>({
    x: [], y: [], z: [],
  });
  const peakRef = useRef(0);
  const peakHoldTime = useRef(0);
  const [peakDb, setPeakDb] = useState(-60);
  const [isClipping, setIsClipping] = useState(false);
  const [shakeRate, setShakeRate] = useState(0);
  const shakeCounterRef = useRef<number[]>([]);
  const animRef = useRef<number>(0);

  /* Track shakes-per-minute */
  useEffect(() => {
    if (isShaking) {
      shakeCounterRef.current.push(Date.now());
    }
    /* Clean entries older than 60 seconds */
    const now = Date.now();
    shakeCounterRef.current = shakeCounterRef.current.filter((t) => now - t < 60000);
    setShakeRate(shakeCounterRef.current.length);
  }, [isShaking, shakeIntensity]);

  /* Peak hold logic — holds peak for 2 seconds then decays */
  useEffect(() => {
    const db = intensityToDb(shakeIntensity);
    if (db > peakRef.current) {
      peakRef.current = db;
      peakHoldTime.current = Date.now();
      setPeakDb(db);
    }

    const iv = setInterval(() => {
      if (Date.now() - peakHoldTime.current > 2000) {
        peakRef.current = Math.max(-60, peakRef.current - 1.5);
        setPeakDb(peakRef.current);
      }
    }, 100);

    return () => clearInterval(iv);
  }, [shakeIntensity]);

  /* Clipping detection — triggers at >95% intensity */
  useEffect(() => {
    if (shakeIntensity > 95) {
      setIsClipping(true);
    } else {
      const timeout = setTimeout(() => setIsClipping(false), 500);
      return () => clearTimeout(timeout);
    }
  }, [shakeIntensity]);

  /* Canvas rendering loop */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const MAX_SAMPLES = W;

    /* Push new samples — simulate X/Y/Z from intensity with phase offsets */
    const t = Date.now() / 1000;
    const noise = () => (Math.random() - 0.5) * 8;
    const base = shakeIntensity / 100;

    historyRef.current.x.push(base * Math.sin(t * 6) * 50 + noise() * base);
    historyRef.current.y.push(base * Math.cos(t * 8 + 1) * 50 + noise() * base);
    historyRef.current.z.push(base * Math.sin(t * 4 + 2.5) * 50 + noise() * base);

    /* Trim to max samples */
    if (historyRef.current.x.length > MAX_SAMPLES) historyRef.current.x.shift();
    if (historyRef.current.y.length > MAX_SAMPLES) historyRef.current.y.shift();
    if (historyRef.current.z.length > MAX_SAMPLES) historyRef.current.z.shift();

    /* Clear with slight trail for phosphor effect */
    ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
    ctx.fillRect(0, 0, W, H);

    /* Draw grid lines */
    ctx.strokeStyle = "#00ff4110";
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 8; i++) {
      const gy = (H / 8) * i;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(W, gy);
      ctx.stroke();
    }
    for (let i = 0; i <= 10; i++) {
      const gx = (W / 10) * i;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, H);
      ctx.stroke();
    }

    /* Center line (0 dB reference) */
    ctx.strokeStyle = "#00ff4122";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();

    /* Draw waveforms for each axis */
    const axes = [
      { data: historyRef.current.x, color: "#00ff41", label: "X" },
      { data: historyRef.current.y, color: "#00ccff", label: "Y" },
      { data: historyRef.current.z, color: "#ff9900", label: "Z" },
    ];

    for (const axis of axes) {
      if (axis.data.length < 2) continue;

      ctx.strokeStyle = axis.color;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = axis.color;
      ctx.shadowBlur = 4;
      ctx.beginPath();

      for (let i = 0; i < axis.data.length; i++) {
        const px = (i / MAX_SAMPLES) * W;
        const py = H / 2 - axis.data[i] * (H / 120);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    /* dB scale on the right side */
    ctx.fillStyle = "#ffffff22";
    ctx.font = "8px monospace";
    ctx.textAlign = "right";
    const dbMarks = [6, 0, -6, -12, -24, -48, -60];
    for (const db of dbMarks) {
      const normalized = (db + 60) / 66; /* 0 to 1 */
      const yPos = H - normalized * H;
      ctx.fillText(`${db > 0 ? "+" : ""}${db}dB`, W - 4, yPos + 3);
    }

    animRef.current = requestAnimationFrame(draw);
  }, [shakeIntensity]);

  useEffect(() => {
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  /* Resize canvas to container */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = 160;
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  const currentDb = intensityToDb(shakeIntensity);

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
        <span>OSCILLOSCOPE</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4122" }} />
        {/* Clipping indicator */}
        <div style={{
          padding: "1px 6px",
          background: isClipping ? "#ff000044" : "#ffffff08",
          border: `1px solid ${isClipping ? "#ff0000" : "#ffffff0a"}`,
          borderRadius: "2px",
          fontSize: "0.4rem",
          color: isClipping ? "#ff0000" : "#ffffff33",
          letterSpacing: "2px",
          animation: isClipping ? "blink 0.3s infinite" : "none",
          transition: "all 0.1s",
        }}>
          CLIP
        </div>
      </div>

      {/* Oscilloscope display */}
      <div style={{
        background: "linear-gradient(180deg, #0a0d0a 0%, #050805 100%)",
        border: "1px solid #00ff4115",
        borderRadius: "4px",
        padding: "0.5rem",
        position: "relative",
        boxShadow: "inset 0 0 20px rgba(0,255,65,0.03), 0 4px 12px rgba(0,0,0,0.5)",
      }}>
        {/* Canvas element */}
        <div style={{ borderRadius: "2px", overflow: "hidden" }}>
          <canvas
            ref={canvasRef}
            style={{ display: "block", width: "100%", height: "160px" }}
          />
        </div>

        {/* Axis legend */}
        <div style={{
          display: "flex",
          gap: "1rem",
          justifyContent: "center",
          marginTop: "0.4rem",
          fontSize: "0.4rem",
          letterSpacing: "1px",
        }}>
          <span style={{ color: "#00ff41" }}>-- X AXIS</span>
          <span style={{ color: "#00ccff" }}>-- Y AXIS</span>
          <span style={{ color: "#ff9900" }}>-- Z AXIS</span>
        </div>
      </div>

      {/* Meters and readings below oscilloscope */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr 1fr",
        gap: "0.4rem",
        marginTop: "0.5rem",
      }}>
        {/* Current level */}
        <div style={{
          border: "1px solid #00ff4118",
          padding: "0.4rem",
          background: "#00ff4106",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "0.4rem", color: "#00ff4155", letterSpacing: "1px", marginBottom: "2px" }}>
            LEVEL
          </div>
          <div style={{
            fontSize: "0.85rem",
            color: currentDb > 0 ? "#ff0000" : currentDb > -12 ? "#ff9900" : "#00ff41",
            fontFamily: "monospace",
          }}>
            {currentDb > -60 ? `${currentDb > 0 ? "+" : ""}${currentDb.toFixed(1)}` : "-INF"}
            <span style={{ fontSize: "0.4rem", color: "#ffffff33" }}>dB</span>
          </div>
        </div>

        {/* Peak hold */}
        <div style={{
          border: "1px solid #ff990018",
          padding: "0.4rem",
          background: "#ff990006",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "0.4rem", color: "#ff990055", letterSpacing: "1px", marginBottom: "2px" }}>
            PEAK HOLD
          </div>
          <div style={{
            fontSize: "0.85rem",
            color: peakDb > 0 ? "#ff0000" : "#ff9900",
            fontFamily: "monospace",
          }}>
            {peakDb > -60 ? `${peakDb > 0 ? "+" : ""}${peakDb.toFixed(1)}` : "-INF"}
            <span style={{ fontSize: "0.4rem", color: "#ffffff33" }}>dB</span>
          </div>
        </div>

        {/* Shake rate */}
        <div style={{
          border: "1px solid #00ccff18",
          padding: "0.4rem",
          background: "#00ccff06",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "0.4rem", color: "#00ccff55", letterSpacing: "1px", marginBottom: "2px" }}>
            RATE
          </div>
          <div style={{
            fontSize: "0.85rem",
            color: "#00ccff",
            fontFamily: "monospace",
          }}>
            {shakeRate}
            <span style={{ fontSize: "0.4rem", color: "#ffffff33" }}>/min</span>
          </div>
        </div>
      </div>

      {/* Current classification */}
      <div style={{
        textAlign: "center",
        marginTop: "0.4rem",
        fontSize: "0.5rem",
        color: "#00ff4155",
        letterSpacing: "2px",
      }}>
        {classifyShakeRate(shakeRate)}
      </div>
    </div>
  );
}
