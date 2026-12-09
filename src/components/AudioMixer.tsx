/**
 * Professional Audio Mixer UI — DAW-style mixing console.
 * Channel strips with faders, VU meters, pan knobs, and gain dials.
 * The Master Bus includes fake compressor/limiter controls that do nothing.
 * VU meters respond to actual device motion intensity in real-time.
 */

import { useState, useEffect, useRef } from "react";

/* Channel strip definitions — each has a humorous audio context */
const CHANNELS = [
  { id: "gentle", name: "GENTLE NUDGE", sub: "(whisper)", color: "#00ff41" },
  { id: "vigorous", name: "VIGOROUS SHAKE", sub: "(concert)", color: "#ffaa33" },
  { id: "desperate", name: "DESPERATE FLAILING", sub: "(speaker damage)", color: "#ff7a7a" },
  { id: "dropped", name: "PHONE DROPPED", sub: "(hardware error)", color: "#e879f9" },
];

/* Fake compressor presets for the Master Bus */
const COMPRESSOR_PRESETS = [
  "TRANSPARENT", "OPTO SMOOTH", "FET PUNCH", "VARI-MU GLUE",
  "BRICK WALL", "SIDECHAIN DUCK", "NY PARALLEL",
];

interface Props {
  /** Current shake intensity 0-100 */
  shakeIntensity: number;
  /** Current volume 0-100 */
  volume: number;
  /** Whether device is actively shaking */
  isShaking: boolean;
}

/* VU meter component — animated bar responding to intensity */
function VUMeter({ level, color, peak }: { level: number; color: string; peak: number }) {
  const segments = 16;
  return (
    <div style={{ display: "flex", flexDirection: "column-reverse", gap: "1px", height: "120px", width: "12px" }}>
      {Array.from({ length: segments }).map((_, i) => {
        const threshold = (i / segments) * 100;
        const active = level > threshold;
        const isPeak = Math.abs(threshold - peak) < (100 / segments);
        /* Top 3 segments are red (clip zone), next 3 are orange, rest are green */
        const segColor = i >= 13 ? "#ff0000" : i >= 10 ? "#ff9900" : color;
        return (
          <div
            key={i}
            style={{
              flex: 1,
              background: active || isPeak ? segColor : "#ffffff08",
              opacity: active ? 1 : isPeak ? 0.7 : 0.15,
              boxShadow: active ? `0 0 4px ${segColor}66` : "none",
              transition: "all 0.06s ease-out",
              borderRadius: "1px",
            }}
          />
        );
      })}
    </div>
  );
}

/* Rotary knob component — visual only, draggable feel */
function Knob({ label, value, color = "#00ff4188" }: { label: string; value: number; color?: string }) {
  /* Map value 0-100 to rotation -135 to +135 degrees */
  const rotation = -135 + (value / 100) * 270;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
      <div style={{
        width: "28px",
        height: "28px",
        borderRadius: "50%",
        background: "linear-gradient(145deg, #2a2a2a, #1a1a1a)",
        border: "1px solid #ffffff15",
        position: "relative",
        boxShadow: "0 2px 4px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.05)",
      }}>
        {/* Knob indicator line */}
        <div style={{
          position: "absolute",
          top: "3px",
          left: "50%",
          width: "2px",
          height: "10px",
          background: color,
          transformOrigin: "bottom center",
          transform: `translateX(-50%) rotate(${rotation}deg)`,
          borderRadius: "1px",
          boxShadow: `0 0 4px ${color}`,
          transition: "transform 0.15s ease-out",
        }} />
      </div>
      <span style={{ fontSize: "0.4rem", color: "#9ca3af", letterSpacing: "1px" }}>{label}</span>
    </div>
  );
}

/* Fader component — vertical slider visual */
function Fader({ level, color }: { level: number; color: string }) {
  return (
    <div style={{
      width: "24px",
      height: "100px",
      background: "linear-gradient(180deg, #1a1a1a 0%, #0d0d0d 100%)",
      border: "1px solid #ffffff10",
      borderRadius: "2px",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Fader track marks */}
      {[0, 25, 50, 75, 100].map((mark) => (
        <div key={mark} style={{
          position: "absolute",
          right: 0,
          bottom: `${mark}%`,
          width: "4px",
          height: "1px",
          background: "#ffffff15",
        }} />
      ))}
      {/* Fader fill */}
      <div style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: `${level}%`,
        background: `linear-gradient(0deg, ${color}22, ${color}44)`,
        transition: "height 0.1s ease-out",
      }} />
      {/* Fader cap / handle */}
      <div style={{
        position: "absolute",
        bottom: `${Math.max(0, Math.min(92, level - 4))}%`,
        left: "1px",
        right: "1px",
        height: "8px",
        background: "linear-gradient(180deg, #555, #333)",
        borderRadius: "1px",
        border: "1px solid #666",
        transition: "bottom 0.1s ease-out",
        boxShadow: "0 1px 3px rgba(0,0,0,0.5)",
      }} />
    </div>
  );
}

export function AudioMixer({ shakeIntensity, isShaking }: Props) {
  /* Per-channel simulated levels derived from shake intensity + randomness */
  const [channelLevels, setChannelLevels] = useState([0, 0, 0, 0]);
  const [peaks, setPeaks] = useState([0, 0, 0, 0]);
  const peakDecayRef = useRef([0, 0, 0, 0]);
  const [compPreset, setCompPreset] = useState(0);
  const [limiterOn, setLimiterOn] = useState(true);
  /* Master gain is display-only for now: nothing changes it after mount. */
  const [masterGain] = useState(75);

  /* Map shake intensity to channel-specific levels with unique response curves */
  useEffect(() => {
    const iv = setInterval(() => {
      const noise = () => (Math.random() - 0.5) * 15;
      const base = shakeIntensity;

      /* Each channel responds differently to shake intensity */
      const levels = [
        Math.max(0, Math.min(100, base * 0.4 + noise())),   /* Gentle — responds to light shakes */
        Math.max(0, Math.min(100, base * 0.8 + noise())),   /* Vigorous — mid-range response */
        Math.max(0, Math.min(100, base * 1.2 + noise())),   /* Desperate — amplified response */
        Math.max(0, Math.min(100, base > 60 ? base * 0.5 + Math.random() * 80 : noise() * 0.3)), /* Dropped — random spikes */
      ];

      setChannelLevels(levels);

      /* Peak hold logic — peaks decay slowly */
      setPeaks((prev) => {
        const next = [...prev];
        for (let i = 0; i < 4; i++) {
          if (levels[i] > peakDecayRef.current[i]) {
            peakDecayRef.current[i] = levels[i];
            next[i] = levels[i];
          } else {
            peakDecayRef.current[i] = Math.max(0, peakDecayRef.current[i] - 1.5);
            next[i] = peakDecayRef.current[i];
          }
        }
        return next;
      });
    }, 60);

    return () => clearInterval(iv);
  }, [shakeIntensity]);

  /* Master bus level — average of all channels */
  const masterLevel = channelLevels.reduce((a, b) => a + b, 0) / channelLevels.length;
  const masterPeak = Math.max(...peaks);

  return (
    <div>
      {/* Section header */}
      <div style={{
        fontSize: "0.58rem",
        letterSpacing: "3px",
        color: "#24cc52",
        marginBottom: "0.8rem",
        display: "flex",
        alignItems: "center",
        gap: "0.5rem",
      }}>
        <span>MIXING CONSOLE</span>
        <div style={{ flex: 1, height: "1px", background: "#00ff4133" }} />
        <span style={{ color: isShaking ? "#ffaa33" : "#24cc52", transition: "color 0.2s" }}>
          {isShaking ? "SIGNAL" : "NO INPUT"}
        </span>
      </div>

      {/* Console body — metallic dark background */}
      <div style={{
        background: "linear-gradient(180deg, #1a1a1a 0%, #111 50%, #0d0d0d 100%)",
        border: "1px solid #ffffff12",
        borderRadius: "4px",
        padding: "0.75rem",
        boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04), 0 4px 12px rgba(0,0,0,0.5)",
      }}>
        {/* Channel strips row */}
        <div style={{ display: "flex", gap: "6px", marginBottom: "0.75rem" }}>
          {CHANNELS.map((ch, i) => (
            <div key={ch.id} style={{
              flex: 1,
              background: "#0a0a0a",
              border: "1px solid #ffffff0a",
              borderRadius: "2px",
              padding: "0.5rem 0.3rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "6px",
            }}>
              {/* Channel label */}
              <div style={{
                fontSize: "0.38rem",
                color: ch.color,
                letterSpacing: "1px",
                textAlign: "center",
                lineHeight: "1.3",
                opacity: 0.9,
              }}>
                {ch.name}
                <div style={{ fontSize: "0.32rem", color: "#9ca3af" }}>{ch.sub}</div>
              </div>

              {/* Knobs row: Pan + Gain */}
              <div style={{ display: "flex", gap: "6px" }}>
                <Knob label="PAN" value={50 + (Math.sin(i + channelLevels[i] * 0.05) * channelLevels[i] * 0.3)} color={ch.color} />
                <Knob label="GAIN" value={channelLevels[i]} color={ch.color} />
              </div>

              {/* VU + Fader side by side */}
              <div style={{ display: "flex", gap: "4px", alignItems: "flex-end" }}>
                <VUMeter level={channelLevels[i]} color={ch.color} peak={peaks[i]} />
                <Fader level={channelLevels[i]} color={ch.color} />
              </div>

              {/* Channel number / solo / mute indicators */}
              <div style={{ display: "flex", gap: "3px" }}>
                <div style={{
                  fontSize: "0.35rem",
                  padding: "1px 4px",
                  background: channelLevels[i] > 10 ? "#00ff4122" : "#ffffff08",
                  color: channelLevels[i] > 10 ? "#00ff41" : "#9ca3af",
                  borderRadius: "1px",
                  letterSpacing: "1px",
                }}>S</div>
                <div style={{
                  fontSize: "0.35rem",
                  padding: "1px 4px",
                  background: "#ffffff08",
                  color: "#ff7a7a",
                  borderRadius: "1px",
                  letterSpacing: "1px",
                }}>M</div>
              </div>
            </div>
          ))}
        </div>

        {/* Master Bus section */}
        <div style={{
          background: "#0d0d0d",
          border: "1px solid #ff990018",
          borderRadius: "2px",
          padding: "0.6rem",
        }}>
          <div style={{
            fontSize: "0.42rem",
            letterSpacing: "3px",
            color: "#ffaa33",
            marginBottom: "0.5rem",
            textAlign: "center",
          }}>
            MASTER BUS
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: "1rem" }}>
            {/* Compressor controls (fake) */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
              <div style={{
                fontSize: "0.35rem",
                color: "#9ca3af",
                letterSpacing: "1px",
                marginBottom: "2px",
              }}>COMPRESSOR</div>
              <div style={{ display: "flex", gap: "6px" }}>
                <Knob label="THRESH" value={65} color="#ffaa33" />
                <Knob label="RATIO" value={40} color="#ffaa33" />
                <Knob label="ATTACK" value={30} color="#ffaa33" />
                <Knob label="RELEASE" value={55} color="#ffaa33" />
              </div>
              <button
                type="button"
                onClick={() => setCompPreset((p) => (p + 1) % COMPRESSOR_PRESETS.length)}
                style={{
                  background: "#ffffff08",
                  border: "1px solid #ffffff22",
                  color: "#ffaa33",
                  fontFamily: "monospace",
                  fontSize: "0.35rem",
                  padding: "2px 8px",
                  cursor: "pointer",
                  letterSpacing: "1px",
                  borderRadius: "1px",
                }}
              >
                {COMPRESSOR_PRESETS[compPreset]}
              </button>
            </div>

            {/* Master VU meters (L/R) */}
            <div style={{ display: "flex", gap: "3px", alignItems: "flex-end" }}>
              <VUMeter level={masterLevel} color="#ff9900" peak={masterPeak} />
              <VUMeter level={Math.max(0, masterLevel - 1.5)} color="#ff9900" peak={masterPeak} />
            </div>

            {/* Limiter + Master Gain */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
              <div style={{
                fontSize: "0.35rem",
                color: "#9ca3af",
                letterSpacing: "1px",
                marginBottom: "2px",
              }}>LIMITER</div>
              <button
                type="button"
                aria-pressed={limiterOn}
                onClick={() => setLimiterOn(!limiterOn)}
                style={{
                  minWidth: "36px",
                  minHeight: "20px",
                  background: limiterOn ? "#ff000044" : "#ffffff08",
                  borderRadius: "2px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  border: `1px solid ${limiterOn ? "#ff7a7a" : "#9ca3af"}`,
                  padding: "1px 6px",
                  fontFamily: "monospace",
                }}
              >
                <span style={{
                  fontSize: "0.3rem",
                  color: limiterOn ? "#ff8585" : "#9ca3af",
                  letterSpacing: "1px",
                }}>{limiterOn ? "ON" : "OFF"}</span>
              </button>
              <Knob label="MASTER" value={masterGain} color="#ffaa33" />
              {/* Gain reduction meter */}
              <div style={{
                fontSize: "0.32rem",
                color: masterLevel > 80 ? "#ff7a7a" : "#9ca3af",
                letterSpacing: "1px",
                transition: "color 0.1s",
              }}>
                GR: -{masterLevel > 80 ? Math.round((masterLevel - 80) * 0.5) : 0}dB
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
