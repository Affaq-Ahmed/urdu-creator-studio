import { AccessibilityInfo, StyleSheet } from 'react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react-native';

import { Button } from '../Button';
import { Chip } from '../Chip';
import { IconButton } from '../IconButton';
import { InlineBanner } from '../InlineBanner';
import { SegmentedControl } from '../SegmentedControl';
import { Sheet } from '../Sheet';
import { SwatchRow } from '../SwatchRow';
import { ToolButton } from '../ToolButton';
import { ValueControl } from '../ValueControl';

/** The larger of the rendered min size and size along one axis, including hitSlop. */
function target(instance: { props: { style?: unknown; hitSlop?: unknown } }, axis: 'width' | 'height'): number {
  const style = StyleSheet.flatten(instance.props.style as never) ?? {};
  const base = Math.max(Number(style[axis] ?? 0), Number(style[axis === 'width' ? 'minWidth' : 'minHeight'] ?? 0));
  const slop = (instance.props.hitSlop ?? {}) as { top?: number; bottom?: number; left?: number; right?: number };
  return base + (axis === 'height' ? (slop.top ?? 0) + (slop.bottom ?? 0) : (slop.left ?? 0) + (slop.right ?? 0));
}

const noop = () => {};
const METRICS = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };
const render = (ui: ReactElement) => rtlRender(<SafeAreaProvider initialMetrics={METRICS}>{ui}</SafeAreaProvider>);

describe('accessibility and touch targets (A12)', () => {
  test('Button: role, label, disabled and busy states, 48 dp', async () => {
    const onPress = jest.fn();
    await render(<Button label="Start" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Start' });
    expect(target(button, 'height')).toBeGreaterThanOrEqual(48);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);

    await render(<Button label="Share" onPress={onPress} loading />);
    const busy = screen.getByRole('button', { name: 'Share' });
    expect(busy.props.accessibilityState).toMatchObject({ busy: true, disabled: true });
    await fireEvent.press(busy);
    expect(onPress).toHaveBeenCalledTimes(1);

    await render(<Button label="Export" onPress={onPress} disabled />);
    expect(screen.getByRole('button', { name: 'Export' })).toBeDisabled();
  });

  test('IconButton: icon-only control carries a label and a 48×48 target', async () => {
    await render(<IconButton icon="undo" label="Undo" onPress={noop} disabled />);
    const button = screen.getByRole('button', { name: 'Undo' });
    expect(target(button, 'width')).toBeGreaterThanOrEqual(48);
    expect(target(button, 'height')).toBeGreaterThanOrEqual(48);
    expect(button).toBeDisabled();
  });

  test('ToolButton: visible label names it, active is a selected state, ≥52 wide and 48 tall', async () => {
    await render(<ToolButton icon="format-text" label="Text" onPress={noop} active />);
    const tool = screen.getByRole('button', { name: 'Text' });
    expect(tool).toBeSelected();
    expect(target(tool, 'width')).toBeGreaterThanOrEqual(52);
    expect(target(tool, 'height')).toBeGreaterThanOrEqual(48);
  });

  test('ToolButton disabled with a reason exposes the reason as a hint', async () => {
    await render(<ToolButton icon="format-text" label="Text" onPress={noop} disabled hint="Up to 3 text layers" />);
    const tool = screen.getByRole('button', { name: 'Text' });
    expect(tool).toBeDisabled();
    expect(tool.props.accessibilityHint).toBe('Up to 3 text layers');
  });

  test('Chip: a radio with a checked state and a 48 dp target', async () => {
    await render(<Chip label="Story 9:16" caption="1080 × 1920" selected onPress={noop} />);
    const chip = screen.getByRole('radio', { name: /Story 9:16/ });
    expect(chip).toBeChecked();
    expect(target(chip, 'height')).toBeGreaterThanOrEqual(48);
  });

  test('SegmentedControl: radio group, one checked segment, selecting calls back', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        label="Format"
        value="jpeg"
        onChange={onChange}
        options={[
          { value: 'jpeg', label: 'JPEG', hint: 'smaller file' },
          { value: 'png', label: 'PNG', hint: 'best quality' },
        ]}
      />,
    );
    // The group is a container (not one merged element), so its own controls stay reachable.
    expect(screen.getByLabelText('Format').props.accessibilityRole).toBe('radiogroup');
    expect(screen.getByRole('radio', { name: /JPEG/ })).toBeChecked();
    const png = screen.getByRole('radio', { name: /PNG/ });
    expect(png).not.toBeChecked();
    expect(target(png, 'height')).toBeGreaterThanOrEqual(48);
    await fireEvent.press(png);
    expect(onChange).toHaveBeenCalledWith('png');
  });

  test('ValueControl: adjustable with value text, increment/decrement actions and labelled steppers', async () => {
    const calls: string[] = [];
    await render(
      <ValueControl
        label="Size"
        value={50}
        min={10}
        max={100}
        step={5}
        format={(v) => `${v}%`}
        onBegin={() => calls.push('begin')}
        onChange={(v) => calls.push(`change ${v}`)}
        onEnd={() => calls.push('end')}
      />,
    );
    const slider = screen.getByRole('adjustable', { name: 'Size' });
    expect(slider).toHaveAccessibilityValue({ min: 10, max: 100, now: 50, text: '50%' });
    await fireEvent(slider, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(calls).toEqual(['begin', 'change 55', 'end']);
    calls.length = 0;
    await fireEvent.press(screen.getByRole('button', { name: 'Decrease Size' }));
    expect(calls).toEqual(['begin', 'change 45', 'end']);
    expect(target(screen.getByRole('button', { name: 'Increase Size' }), 'height')).toBeGreaterThanOrEqual(48);
  });

  test('ValueControl shows its label on screen, read once (by the slider) for screen readers', async () => {
    await render(<ValueControl label="Box height" value={5} min={1} max={10} step={1} onBegin={noop} onChange={noop} onEnd={noop} />);
    expect(screen.getByText('Box height', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Box height')).toBeNull();
  });

  test('ValueControl stops at its limits', async () => {
    const onChange = jest.fn();
    await render(<ValueControl label="Opacity" value={100} min={10} max={100} step={10} onBegin={noop} onChange={onChange} onEnd={noop} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Increase Opacity' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  test('SwatchRow: each swatch is a named radio; the selected one is checked; 48 dp targets', async () => {
    const onSelect = jest.fn();
    await render(
      <SwatchRow
        label="Text colour"
        value="#FFFFFFFF"
        onSelect={onSelect}
        colors={[
          { value: '#FFFFFFFF', name: 'White' },
          { value: '#1D1B18FF', name: 'Ink' },
        ]}
      />,
    );
    expect(screen.getByRole('radio', { name: 'White' })).toBeChecked();
    const ink = screen.getByRole('radio', { name: 'Ink' });
    expect(target(ink, 'width')).toBeGreaterThanOrEqual(48);
    await fireEvent.press(ink);
    expect(onSelect).toHaveBeenCalledWith('#1D1B18FF');
  });

  test('InlineBanner: an alert with its action, announced to screen readers', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(noop);
    const onAction = jest.fn();
    await render(<InlineBanner tone="warning" message="Text doesn't fit." actionLabel="Select layer" onAction={onAction} />);
    expect(screen.getByRole('alert', { name: "Text doesn't fit." })).toBeTruthy();
    expect(announce).toHaveBeenCalledWith("Text doesn't fit.");
    await fireEvent.press(screen.getByRole('button', { name: 'Select layer' }));
    expect(onAction).toHaveBeenCalled();
    announce.mockRestore();
  });
});

describe('Sheet', () => {
  test('has a header title and a labelled close button; the scrim also closes it', async () => {
    const onClose = jest.fn();
    await render(
      <Sheet visible title="Export" onClose={onClose}>
        {null}
      </Sheet>,
    );
    expect(screen.getByRole('header', { name: 'Export' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Close Export' }));
    await fireEvent.press(screen.getByTestId('sheet-scrim', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test('slides normally and cross-fades when reduce motion is on (A12)', async () => {
    // Opened the way the Export sheet is: mounted hidden, shown once the setting has been read.
    const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled');
    const exportSheet = (visible: boolean) => (
      <SafeAreaProvider initialMetrics={METRICS}>
        <Sheet visible={visible} title="Export" onClose={noop}>
          {null}
        </Sheet>
      </SafeAreaProvider>
    );
    spy.mockResolvedValue(false);
    const first = await rtlRender(exportSheet(false));
    await first.rerender(exportSheet(true));
    expect(screen.getByTestId('sheet-modal').props.animationType).toBe('slide');
    await first.unmount();
    spy.mockResolvedValue(true);
    const second = await rtlRender(exportSheet(false));
    await second.rerender(exportSheet(true));
    expect(screen.getByTestId('sheet-modal').props.animationType).toBe('fade');
    spy.mockRestore();
  });
});
