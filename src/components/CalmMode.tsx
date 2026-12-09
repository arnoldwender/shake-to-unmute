/**
 * Calm Mode Toggle — does absolutely nothing.
 * Clicking it shows a snarky toast message.
 */

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function CalmMode() {
  const [toggled, setToggled] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  /* Snarky messages that rotate on each click */
  const messages = [
    "Calm mode has no effect. Keep shaking.",
    "Nice try. Shake harder.",
    "There is no calm. Only shake.",
    "Error 418: Calm not found.",
    "Calm mode requires 10,000 shakes to unlock. (It doesn't.)",
    "This button is decorative. Like your volume slider used to be.",
    "Calm was deprecated in v2.0. We only support chaos now.",
    "You thought this would work? Adorable.",
  ];

  const [msgIndex, setMsgIndex] = useState(0);

  function handleToggle() {
    setToggled((prev) => !prev);
    setMsgIndex((prev) => (prev + 1) % messages.length);
    setShowToast(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setShowToast(false), 2500);
  }

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={toggled}
        style={{
          width: "100%",
          textAlign: "left",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          border: "1px solid #00ff4144",
          padding: "0.6rem 0.75rem",
          cursor: "pointer",
          background: "#00ff4108",
          fontFamily: "monospace",
        }}
      >
        <div>
          <div style={{
            fontSize: "0.65rem",
            color: "#38d968",
            letterSpacing: "1px",
          }}>
            Enable Calm Mode
          </div>
          <div style={{
            fontSize: "0.48rem",
            color: "#24cc52",
            marginTop: "0.1rem",
          }}>
            Reduce shake requirements
          </div>
        </div>

        {/* Fake toggle switch */}
        <div style={{
          width: "36px",
          height: "18px",
          borderRadius: "9px",
          background: toggled ? "#00ff4133" : "#ffffff18",
          position: "relative",
          transition: "background 0.3s",
        }}>
          <motion.div
            animate={{ x: toggled ? 18 : 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            style={{
              width: "18px",
              height: "18px",
              borderRadius: "50%",
              background: toggled ? "#00ff41" : "#9ca3af",
              position: "absolute",
              top: 0,
              left: 0,
            }}
          />
        </div>
      </button>

      {/* Toast notification */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: "calc(100% + 0.5rem)",
              background: "#1a1a1a",
              border: "1px solid #ffaa33",
              padding: "0.5rem 0.75rem",
              fontSize: "0.6rem",
              color: "#ffaa33",
              textAlign: "center",
              letterSpacing: "1px",
              zIndex: 100,
            }}
          >
            {messages[msgIndex]}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
