import { useEffect, useState } from "react";

export default function useAnimatedPresence(open) {
  const [present, setPresent] = useState(open);

  useEffect(() => {
    if (open) {
      setPresent(true);
      return undefined;
    }
    if (!present) return undefined;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setPresent(false), reducedMotion ? 80 : 140);
    return () => clearTimeout(timer);
  }, [open, present]);

  return present;
}
