import { useEffect, useRef, useState } from "react";

/**
 * A flag that turns itself off after `durationMs`, such as "Copiato" after a copy.
 * Showing it again restarts the timer; unmounting cancels it.
 */
export function useTemporaryFlag(durationMs: number) {
  const [isOn, setIsOn] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const show = () => {
    window.clearTimeout(timerRef.current);
    setIsOn(true);
    timerRef.current = window.setTimeout(() => setIsOn(false), durationMs);
  };

  return [isOn, show] as const;
}
