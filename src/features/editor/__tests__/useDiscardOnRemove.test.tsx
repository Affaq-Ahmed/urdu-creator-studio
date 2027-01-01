import { StrictMode, useEffect, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react-native';

import { useDiscardOnRemove } from '../useDiscardOnRemove';

function fakeNavigation() {
  const listeners = new Set<() => void>();
  return {
    addListener: (_event: 'removed', cb: () => void) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    /** As documented: emitted after the route is removed and its component unmounted. */
    emitRemoved: () => listeners.forEach((cb) => cb()),
  };
}

const microtask = () => new Promise<void>((resolve) => queueMicrotask(resolve));

test('an unmount without a removal (StrictMode replay, remount) never discards the draft', async () => {
  const nav = fakeNavigation();
  const discard = jest.fn();
  const hook = await renderHook(() => useDiscardOnRemove(nav, discard), { wrapper: StrictMode });
  await hook.unmount();
  await microtask();
  nav.emitRemoved(); // a later, unrelated event reaches no listener
  expect(discard).not.toHaveBeenCalled();
});

test('removal discards the draft once, though the navigator emits after the hook has cleaned up', async () => {
  const nav = fakeNavigation();
  const discard = jest.fn();
  // Rendered after the hook, so its cleanup (the emission) runs right after the hook's cleanup.
  function Navigator() {
    useEffect(() => () => nav.emitRemoved(), []);
    return null;
  }
  const wrapper = ({ children }: { children: ReactNode }) => (
    <>
      {children}
      <Navigator />
    </>
  );
  const hook = await renderHook(() => useDiscardOnRemove(nav, discard), { wrapper });
  await hook.unmount();
  expect(discard).toHaveBeenCalledTimes(1);
});
