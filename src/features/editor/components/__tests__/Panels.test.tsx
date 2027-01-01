import { fireEvent, render, screen } from '@testing-library/react-native';

import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';
import type { TextLayer } from '@/rendering/scene';

import { editorStore } from '../../store';
import { ContextPanel } from '../Panels';

const title = () => editorStore.getState().history.present.layers.find((l) => l.id === 'title') as TextLayer;

beforeEach(() => {
  editorStore.getState().load(sceneFromTemplate(templateById('f-rounded')!.template), 'f-rounded');
  editorStore.getState().select({ kind: 'text', id: 'title' });
  editorStore.getState().openPanel('size');
});

test('the Size panel changes box height with buttons, as one undo step (button path for the corner drag)', async () => {
  const before = title().rect;
  await render(<ContextPanel scene={editorStore.getState().history.present} onAddText={() => {}} onEditText={() => {}} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Increase Box height' }));
  expect(title().rect.h).toBeGreaterThan(before.h);
  expect(title().rect).toMatchObject({ x: before.x, y: before.y, w: before.w });
  editorStore.getState().undo();
  expect(title().rect).toEqual(before);
});
