/**
 * Mouse trail with particle effects for desktop shake mode.
 * Renders fading dots along the mouse path with glow intensity
 * proportional to shake strength.
 */

import { motion } from "framer-motion";

interface Props {
  trail: { x: number; y: number; age: number }[];
  intensity: number;
}

export function MouseTrail({ trail, intensity }: Props) {
  if (trail.length === 0) return null;

  const color = intensity > 80 ? "#ff0000" : intensity > 50 ? "#ff9900" : "#00ff41";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9990,
      }}
    >
      {trail.map((point, i) => {
        const opacity = Math.max(0, 1 - point.age / 15);
        const size = Math.max(3, (intensity / 100) * 12) * opacity;
        return (
          <motion.div
            key={`${i}-${point.x}-${point.y}`}
            initial={{ scale: 1.5, opacity: opacity * 0.8 }}
            animate={{ scale: 0.5, opacity: 0 }}
            transition={{ duration: 0.4 }}
            style={{
              position: "absolute",
              left: point.x - size / 2,
              top: point.y - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              boxShadow: `0 0 ${size * 2}px ${color}88`,
            }}
          />
        );
      })}
    </div>
  );
}
