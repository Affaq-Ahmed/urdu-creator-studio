import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** The last known system setting, shared so later screens start with it. null until first read. */
let known: boolean | null = null;

/**
 * The system reduce-motion setting: true or false once known, null while the first read is pending.
 * Callers treat null as "reduce" so nothing slides before the setting is known.
 */
export function useReduceMotion(): boolean | null {
  const [reduce, setReduce] = useState<boolean | null>(known);
  useEffect(() => {
    let live = true;
    const update = (value: boolean) => {
      known = value;
      if (live) setReduce(value);
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(update)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', update);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
