import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * The system reduce-motion setting: true or false once read, null while this mount's read is pending.
 * Every mount reads afresh (the setting can change while nothing listens), and callers treat null as
 * "reduce", so nothing slides before the current setting is known.
 */
export function useReduceMotion(): boolean | null {
  const [reduce, setReduce] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    const update = (value: boolean) => {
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
