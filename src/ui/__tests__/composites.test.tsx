import { AccessibilityInfo, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { ConfirmSheet } from '../ConfirmSheet';
import { Toast } from '../Toast';
import { TopBar } from '../TopBar';

const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

test('ConfirmSheet: consequence text, destructive confirm and cancel', async () => {
  const onConfirm = jest.fn();
  const onCancel = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ConfirmSheet visible title="Discard this poster?" message="Your changes will be lost." confirmLabel="Discard" onConfirm={onConfirm} onCancel={onCancel} />
    </SafeAreaProvider>,
  );
  expect(screen.getByRole('header', { name: 'Discard this poster?' })).toBeTruthy();
  expect(screen.getByText('Your changes will be lost.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(onCancel).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Discard' }));
  expect(onConfirm).toHaveBeenCalled();
});

test('Toast: hidden when not visible; announced when shown', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const { rerender } = await render(<Toast message="Shared" visible={false} />);
  expect(screen.queryByText('Shared')).toBeNull();
  await rerender(<Toast message="Shared" visible />);
  expect(screen.getByText('Shared')).toBeTruthy();
  expect(announce).toHaveBeenCalledWith('Shared');
  announce.mockRestore();
});

test('TopBar: title is a header; leading and trailing slots render', async () => {
  await render(<TopBar title="Editor" leading={<Text>L</Text>} trailing={<Text>R</Text>} />);
  expect(screen.getByRole('header', { name: 'Editor' })).toBeTruthy();
  expect(screen.getByText('L')).toBeTruthy();
  expect(screen.getByText('R')).toBeTruthy();
});
