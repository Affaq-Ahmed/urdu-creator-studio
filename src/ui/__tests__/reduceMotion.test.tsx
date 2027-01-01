import { AccessibilityInfo } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Sheet } from '../Sheet';

// Its own file so the module starts with the setting unknown, as on app launch.
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const sheet = () => (
  <SafeAreaProvider initialMetrics={metrics}>
    <Sheet visible title="New poster" onClose={() => {}}>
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
  await act(async () => resolve(false));
  expect(screen.getByTestId('sheet-modal').props.animationType).toBe('slide');
  spy.mockRestore();
});

test('reopening after the setting changed while no sheet was open does not slide (R2-B3)', async () => {
  const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const first = await render(sheet());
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
