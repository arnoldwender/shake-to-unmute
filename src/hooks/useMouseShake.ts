/**
 * Desktop mouse shake detection hook.
 * Tracks rapid mouse movements and interprets them as "shaking"
 * when no DeviceMotion API is available.
 */

import { useEffect, useRef, useCallback, useState } from "react";

interface MouseShakeResult {
  intensity: number;
  isShaking: boolean;
  /** Trail of recent mouse positions for particle rendering */
  trail: { x: number; y: number; age: number }[];
  /** Whether we're in desktop/mouse mode */
  isDesktopMode: boolean;
}

export function useMouseShake(enabled: boolean): MouseShakeResult {
  const [intensity, setIntensity] = useState(0);
  const [isShaking, setIsShaking] = useState(false);
  const [trail, setTrail] = useState<{ x: number; y: number; age: number }[]>([]);
  const [isDesktopMode, setIsDesktopMode] = useState(false);

  const lastPos = useRef({ x: 0, y: 0 });
  const velocities = useRef<number[]>([]);
  const lastTime = useRef(Date.now());
  const shakeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trailRef = useRef<{ x: number; y: number; age: number }[]>([]);
  const rafRef = useRef<number | null>(null);

  /* Detect if we're on desktop (no touch + no DeviceMotion events received) */
  useEffect(() => {
    const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    /* Even touch devices sometimes have mouse — we check for DeviceMotion later */
    if (!hasTouch) {
      setIsDesktopMode(true);
    }

    /* Also listen for a single devicemotion to confirm mobile */
    const handler = () => {
      setIsDesktopMode(false);
      window.removeEventListener("devicemotion", handler);
    };
    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!enabled) return;

      const now = Date.now();
      const dt = now - lastTime.current;
      if (dt < 10) return; /* Throttle to ~100fps */

      const dx = e.clientX - lastPos.current.x;
      const dy = e.clientY - lastPos.current.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      const velocity = distance / Math.max(dt, 1) * 16; /* Normalize to ~60fps equivalent */

      lastPos.current = { x: e.clientX, y: e.clientY };
      lastTime.current = now;

      /* Keep a rolling window of recent velocities */
      velocities.current.push(velocity);
      if (velocities.current.length > 15) velocities.current.shift();

      /* Calculate intensity from average velocity + direction changes */
      const avgVelocity = velocities.current.reduce((a, b) => a + b, 0) / velocities.current.length;
      const normalized = Math.min(100, avgVelocity * 2.5);

      setIntensity(normalized);

      /* Track mouse trail for particle effects */
      trailRef.current.push({ x: e.clientX, y: e.clientY, age: 0 });
      if (trailRef.current.length > 20) trailRef.current.shift();

      if (normalized > 25) {
        setIsShaking(true);
        if (shakeTimeout.current) clearTimeout(shakeTimeout.current);
        shakeTimeout.current = setTimeout(() => {
          setIsShaking(false);
          velocities.current = [];
        }, 300);
      }
    },
    [enabled]
  );

  /* Age and clean up trail points via requestAnimationFrame */
  useEffect(() => {
    if (!isDesktopMode || !enabled) return;

    const tick = () => {
      trailRef.current = trailRef.current
        .map((p) => ({ ...p, age: p.age + 1 }))
        .filter((p) => p.age < 15);
      setTrail([...trailRef.current]);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isDesktopMode, enabled]);

  useEffect(() => {
    if (!isDesktopMode || !enabled) return;
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [isDesktopMode, enabled, handleMouseMove]);

  /* Decay intensity when not moving */
  useEffect(() => {
    if (!isDesktopMode || !enabled) return;
    const iv = setInterval(() => {
      setIntensity((prev) => Math.max(0, prev - 3));
    }, 100);
    return () => clearInterval(iv);
  }, [isDesktopMode, enabled]);

  return { intensity, isShaking, trail, isDesktopMode };
}
