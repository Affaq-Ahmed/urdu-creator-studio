import { AccessibilityInfo } from 'react-native';
import { act, render, renderHook, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Sheet, usePresentedAnimation } from '../Sheet';

// Its own file so the module starts with the setting unknown, as on app launch.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const sheet = (visible = true) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <Sheet visible={visible} title="New poster" onClose={() => {}}>
      {null}
    </Sheet>
  </SafeAreaProvider>
);

test('a sheet shown before the reduce-motion setting is known does not slide (R1-B6, A12)', async () => {
  let resolve!: (value: boolean) => void;
  const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise((r) => (resolve = r)));
  await render(sheet());
  expect(screen.getByTestId('sheet-modal').props.visible).toBe(true);
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('fade');
  // The open sheet keeps its animation: changing it makes Android dismiss and re-show the dialog (run 3 R1-B1).
  await act(async () => resolve(false));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('fade');
  spy.mockRestore();
});

test('a sheet mounted hidden uses the known setting when it opens, and keeps it while open', async () => {
  let resolve!: (value: boolean) => void;
  const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise((r) => (resolve = r)));
  let changed: (value: boolean) => void = () => {};
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementationOnce(((_event: string, handler: (value: boolean) => void) => {
    changed = handler;
    return { remove: () => {} };
  }) as never);
  const view = await render(sheet(false));
  await act(async () => resolve(false));
  await view.rerender(sheet(true));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('slide');
  await act(async () => changed(true));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('slide');
  spy.mockRestore();
});

test('reopening after the setting changed while no sheet was open does not slide (R2-B3)', async () => {
  const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const first = await render(sheet(false));
  await first.rerender(sheet(true));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('slide');
  await first.unmount();

  // Reduce Motion is switched on in system settings; the fresh read is still pending.
  let resolve!: (value: boolean) => void;
  spy.mockReturnValue(new Promise((r) => (resolve = r)));
  await render(sheet());
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('fade');
  await act(async () => resolve(true));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('fade');
  spy.mockRestore();
});

test('closing keeps the animation the sheet opened with; the new setting applies on reopening (run 3 R2-B1)', async () => {
  // Jest's Modal renders nothing while hidden, so the animation prop is checked on the hook itself.
  // iOS keeps the native modal until dismissal ends and applies the transition style first.
  const hook = await renderHook(({ visible, reduce }: { visible: boolean; reduce: boolean | null }) => usePresentedAnimation(visible, reduce), {
    initialProps: { visible: false, reduce: null },
  });
  await hook.rerender({ visible: true, reduce: null });
  expect(hook.result.current).toBe('fade');
  await hook.rerender({ visible: true, reduce: false });
  expect(hook.result.current).toBe('fade');
  await hook.rerender({ visible: false, reduce: false });
  expect(hook.result.current).toBe('fade');
  await hook.rerender({ visible: true, reduce: false });
  expect(hook.result.current).toBe('slide');
  await hook.rerender({ visible: false, reduce: true });
  expect(hook.result.current).toBe('slide');
  await hook.rerender({ visible: true, reduce: true });
  expect(hook.result.current).toBe('fade');
});
