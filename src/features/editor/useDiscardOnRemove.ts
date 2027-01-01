import { useEffect, useRef } from 'react';

type RemovableNavigation = { addListener: (event: 'removed', callback: () => void) => () => void };

/**
 * Discards the draft (releasing its photos) when the editor route is really removed. The
 * navigator's `removed` event fires only after an actual removal, never for React's StrictMode
 * effect replay or a remount; it arrives after unmount, so unsubscribing waits a microtask.
 */
export function useDiscardOnRemove(navigation: RemovableNavigation, discard: () => void): void {
  const latest = useRef(discard);
  useEffect(() => {
    latest.current = discard;
  });
  useEffect(() => {
    const unsubscribe = navigation.addListener('removed', () => latest.current());
    return () => queueMicrotask(unsubscribe);
  }, [navigation]);
}
