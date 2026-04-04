/**
 * Animated volume bar with glow effects.
 * 20 vertical bars that fill based on current volume level.
 * Colors shift from green → orange → red at higher levels.
 */

import { motion } from "framer-motion";

interface Props {
  volume: number;
}

export function VolumeBar({ volume }: Props) {
  const bars = 20;
  return (
    <div style={{ display: "flex", gap: "3px", alignItems: "flex-end", height: "70px" }}>
      {Array.from({ length: bars }).map((_, i) => {
        const threshold = (i / bars) * 100;
        const active = volume > threshold;
        const color = i < 8 ? "#00ff41" : i < 14 ? "#ff9900" : "#ff0000";
        return (
          <motion.div
            key={i}
            initial={{ scaleY: 0 }}
            animate={{
              scaleY: active ? 1 : 0.15,
              opacity: active ? 1 : 0.2,
            }}
            transition={{ duration: 0.08, ease: "easeOut" }}
            style={{
              flex: 1,
              height: `${20 + (i / bars) * 80}%`,
              background: active ? color : "#ffffff11",
              boxShadow: active ? `0 0 8px ${color}, 0 0 16px ${color}44` : "none",
              transformOrigin: "bottom",
              borderRadius: "1px 1px 0 0",
            }}
          />
        );
      })}
    </div>
  );
}
