/**
 * Client motion and data-saver preference helpers.
 */

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
  };
}

export function shouldReduceMotionOrData(): boolean {
  if (typeof window === "undefined") return false;
  const reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nav = navigator as NavigatorWithConnection;
  const saveData = Boolean(nav.connection?.saveData);
  return reducedMotion || saveData;
}
