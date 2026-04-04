import { useState, useEffect, useRef } from "react";

const GLITCH_CHARS = "!@#$%^&*[]|/?";
function glitchText(text: string, intensity: number) {
  return text.split("").map((c) =>
    Math.random() < intensity ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)] : c
  ).join("");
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

function VolumeBar({ volume }: { volume: number }) {
  const bars = 20;
  return (
    <div style={{ display: "flex", gap: "3px", alignItems: "flex-end", height: "60px" }}>
      {Array.from({ length: bars }).map((_, i) => {
        const threshold = (i / bars) * 100;
        const active = volume > threshold;
        const color = i < 8 ? "#00ff41" : i < 14 ? "#ff9900" : "#ff0000";
        return (
          <div key={i} style={{
            flex: 1,
            height: `${20 + (i / bars) * 80}%`,
            background: active ? color : "#ffffff11",
            boxShadow: active ? `0 0 6px ${color}` : "none",
            transition: "background 0.1s, box-shadow 0.1s",
          }} />
        );
      })}
    </div>
  );
}

export default function App() {
  const [volume, setVolume] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [message, setMessage] = useState(MESSAGES[0]);
  const [shakeCount, setShakeCount] = useState(0);
  const [permission, setPermission] = useState("unknown");
  const [shakeIntensity, setShakeIntensity] = useState(0);
  const [history, setHistory] = useState<string[]>([]);
  const [titleGlitch, setTitleGlitch] = useState("SHAKE TO UNMUTE");
  /* Tracks previous accelerometer reading for delta calculation */
  const [, setLastAccel] = useState({ x: 0, y: 0, z: 0 });
  const shakeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const base = "SHAKE TO UNMUTE";
    const iv = setInterval(() => {
      setTitleGlitch(glitchText(base, 0.12));
      setTimeout(() => setTitleGlitch(base), 120);
    }, 4000);
    return () => clearInterval(iv);
  }, []);

  function requestPermission() {
    const DME = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (typeof DeviceMotionEvent !== "undefined" && typeof DME.requestPermission === "function") {
      DME.requestPermission()
        .then((state: string) => {
          setPermission(state);
          if (state === "granted") startListening();
        })
        .catch(() => setPermission("denied"));
    } else {
      setPermission("granted");
      startListening();
    }
  }

  function startListening() {
    window.addEventListener("devicemotion", handleMotion);
  }

  function handleMotion(e: DeviceMotionEvent) {
    const acc = e.accelerationIncludingGravity;
    if (!acc) return;
    const { x = 0, y = 0, z = 0 } = acc;

    setLastAccel((prev) => {
      const dx = Math.abs((x || 0) - prev.x);
      const dy = Math.abs((y || 0) - prev.y);
      const dz = Math.abs((z || 0) - prev.z);
      const intensity = dx + dy + dz;

      setShakeIntensity(Math.min(100, intensity * 3));

      if (intensity > 8) {
        setShaking(true);
        setShakeCount((c) => c + 1);

        const increase = Math.min(intensity * 0.8, 8);
        setVolume((v) => Math.min(100, v + increase));

        setMessage(MESSAGES[Math.floor(Math.random() * MESSAGES.length)]);
        setHistory((h) => [...h.slice(-4), `+${increase.toFixed(1)} (shake d=${intensity.toFixed(1)})`]);

        if (shakeTimeout.current) clearTimeout(shakeTimeout.current);
        shakeTimeout.current = setTimeout(() => {
          setShaking(false);
          const decay = setInterval(() => {
            setVolume((v) => {
              if (v <= 0) { clearInterval(decay); return 0; }
              return Math.max(0, v - 2);
            });
          }, 300);
          setTimeout(() => clearInterval(decay), 5000);
        }, 500);
      }

      return { x: x || 0, y: y || 0, z: z || 0 };
    });
  }

  const volumeLabel = VOLUME_LABELS.reduce((acc, cur) => volume >= cur.v ? cur : acc, VOLUME_LABELS[0]);

  return (
    <div style={{ minHeight: "100vh", background: "#000", color: "#00ff41", fontFamily: "monospace", position: "relative", overflow: "hidden" }}>
      <style>{`
        * { box-sizing: border-box; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes scandown { 0%{top:-5%} 100%{top:105%} }
        @keyframes shake { 0%,100%{transform:rotate(0deg)} 25%{transform:rotate(-3deg)} 75%{transform:rotate(3deg)} }
        @keyframes pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.05)} }
        .shaking { animation: shake 0.1s infinite; }
        .pulsing { animation: pulse 0.5s infinite; }
      `}</style>

      <div style={{ position:"fixed", inset:0, background:"repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,255,65,0.012) 2px,rgba(0,255,65,0.012) 4px)", pointerEvents:"none", zIndex:9999 }} />
      <div style={{ position:"fixed", inset:0, background:"radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,0.7) 100%)", pointerEvents:"none", zIndex:9998 }} />
      <div style={{ position:"fixed", left:0, right:0, height:"2px", background:"rgba(0,255,65,0.06)", animation:"scandown 7s linear infinite", zIndex:9997, pointerEvents:"none" }} />

      <div style={{ maxWidth: "600px", margin: "0 auto", padding: "2rem 1.5rem" }}>

        <div style={{ textAlign: "center", marginBottom: "2rem", borderBottom: "1px solid #00ff4133", paddingBottom: "1.5rem" }}>
          <div style={{ fontSize: "0.65rem", letterSpacing: "6px", color: "#00ff4155", marginBottom: "0.5rem" }}>WENDER MEDIA HAPTIC AUDIO SUITE</div>
          <h1 style={{ fontSize: "clamp(1.4rem,5vw,2.5rem)", fontWeight: "normal", margin: "0 0 0.3rem", letterSpacing: "4px", textShadow: "0 0 20px #00ff41,0 0 40px #00ff41" }}>
            {titleGlitch}
          </h1>
          <div style={{ fontSize: "0.7rem", color: "#00ff4188", letterSpacing: "2px" }}>
            v6.6.6 -- THE ONLY VOLUME CONTROL THAT REQUIRES PHYSICAL EFFORT
          </div>
          <div style={{ marginTop: "0.75rem", display: "flex", justifyContent: "center", gap: "1.5rem", fontSize: "0.6rem", color: "#00ff4444", flexWrap: "wrap" }}>
            <span>ARM DAY CERTIFIED</span>
            <span>GYROSCOPE POWERED</span>
            <span>NEIGHBORS WARNED</span>
            <span>FITT'S LAW BROKEN</span>
          </div>
        </div>

        {permission === "unknown" && (
          <div style={{ textAlign: "center", padding: "2rem 0" }}>
            <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>📱</div>
            <div style={{ fontSize: "0.75rem", color: "#00ff4188", marginBottom: "1.5rem", lineHeight: "1.8", letterSpacing: "1px" }}>
              This volume control requires access to your device motion sensor.<br />
              <span style={{ color: "#ff990088" }}>No motion = no audio. This is a feature, not a bug.</span>
            </div>
            <button onClick={requestPermission}
              style={{ background: "transparent", border: "1px solid #00ff41", color: "#00ff41", fontFamily: "monospace", fontSize: "0.85rem", padding: "0.75rem 2rem", cursor: "pointer", letterSpacing: "3px", boxShadow: "0 0 20px #00ff4133" }}>
              GRANT MOTION ACCESS
            </button>
          </div>
        )}

        {permission === "denied" && (
          <div style={{ textAlign: "center", padding: "2rem", border: "1px solid #ff000033", color: "#ff000088", fontSize: "0.75rem", lineHeight: "1.8" }}>
            MOTION ACCESS DENIED<br />
            <span style={{ fontSize: "0.62rem", opacity: 0.6 }}>You have chosen silence. A valid life choice.</span>
          </div>
        )}

        {permission === "granted" && (
          <div>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <div className={shaking ? "shaking" : ""} style={{
                fontSize: "6rem", fontFamily: "monospace", letterSpacing: "-4px",
                color: volume > 80 ? "#ff0000" : volume > 50 ? "#ff9900" : "#00ff41",
                textShadow: `0 0 30px ${volume > 80 ? "#ff0000" : volume > 50 ? "#ff9900" : "#00ff41"}`,
                transition: "color 0.3s, text-shadow 0.3s",
                lineHeight: 1,
              }}>
                {Math.round(volume)}
              </div>
              <div style={{ fontSize: "0.62rem", color: "#00ff4166", letterSpacing: "3px", marginTop: "0.25rem" }}>
                {volumeLabel.label}
              </div>
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <VolumeBar volume={volume} />
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
              <div style={{ fontSize: "0.6rem", letterSpacing: "3px", color: "#00ff4166", marginBottom: "0.4rem" }}>
                SHAKE INTENSITY: {Math.round(shakeIntensity)}%
              </div>
              <div style={{ height: "6px", background: "#00ff4111" }}>
                <div style={{
                  height: "100%", width: `${shakeIntensity}%`,
                  background: shakeIntensity > 80 ? "#ff0000" : shakeIntensity > 50 ? "#ff9900" : "#00ff41",
                  boxShadow: `0 0 10px currentColor`,
                  transition: "width 0.1s",
                }} />
              </div>
            </div>

            <div style={{ textAlign: "center", marginBottom: "1.5rem", minHeight: "2rem" }}>
              <div className={shaking ? "pulsing" : ""} style={{
                fontSize: "0.8rem", letterSpacing: "2px",
                color: shaking ? "#ff9900" : "#00ff4166",
                textShadow: shaking ? "0 0 10px #ff9900" : "none",
                transition: "all 0.2s",
              }}>
                {message}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginBottom: "1.5rem" }}>
              {[
                { label: "TOTAL SHAKES", value: shakeCount },
                { label: "CURRENT VOLUME", value: `${Math.round(volume)}%` },
                { label: "SHAKE STATUS", value: shaking ? "ACTIVE" : "IDLE" },
                { label: "VOLUME DECAY", value: "2%/300ms" },
              ].map((s, i) => (
                <div key={i} style={{ border: "1px solid #00ff4122", padding: "0.6rem 0.75rem", background: "#00ff4108" }}>
                  <div style={{ fontSize: "0.55rem", letterSpacing: "2px", color: "#00ff4166", marginBottom: "0.2rem" }}>{s.label}</div>
                  <div style={{ fontSize: "0.82rem", color: "#00ff41" }}>{s.value}</div>
                </div>
              ))}
            </div>

            {history.length > 0 && (
              <div style={{ marginBottom: "1.5rem" }}>
                <div style={{ fontSize: "0.58rem", letterSpacing: "3px", color: "#00ff4155", marginBottom: "0.5rem" }}>SHAKE LOG</div>
                {history.map((h, i) => (
                  <div key={i} style={{ fontSize: "0.65rem", color: "#00ff4177", lineHeight: "1.8" }}>{">"} {h}</div>
                ))}
              </div>
            )}

            {volume > 0 && !shaking && (
              <div style={{ textAlign: "center", fontSize: "0.62rem", color: "#ff000066", letterSpacing: "2px", animation: "blink 1s infinite" }}>
                WARNING: VOLUME DECAYING -- KEEP SHAKING TO MAINTAIN
              </div>
            )}
          </div>
        )}

        <div style={{ borderTop: "1px solid #00ff4122", paddingTop: "1.5rem", marginTop: "2rem", textAlign: "center", fontSize: "0.58rem", color: "#00ff4133", letterSpacing: "2px", lineHeight: "2.2" }}>
          <div>SHAKE TO UNMUTE IS NOT RESPONSIBLE FOR BROKEN PHONES, SPRAINED WRISTS, OR NOISE COMPLAINTS</div>
          <div>BUILT BY WENDER MEDIA -- WE COULD HAVE USED A SLIDER. WE CHOSE CHAOS.</div>
          <div style={{ color: "#ff000022", marginTop: "0.3rem" }}>HTTP 418 -- VOLUME KNOBS ARE TEAPOTS TOO</div>
        </div>
      </div>
    </div>
  );
}
