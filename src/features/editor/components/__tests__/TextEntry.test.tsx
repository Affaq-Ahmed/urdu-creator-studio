import { fireEvent, render, screen } from '@testing-library/react-native';

import { templateById } from '@/features/templates/registry';
import { sceneFromTemplate } from '@/features/templates/schema';
import type { TextLayer } from '@/rendering/scene';

import { editorStore } from '../../store';
import { ContextPanel } from '../Panels';
import { TextEntry } from '../TextEntry';

const wish = () => editorStore.getState().history.present.layers.find((l) => l.id === 'wish') as TextLayer;

async function openEntry() {
  return render(<TextEntry layer={wish()} onClose={() => {}} />);
}

beforeEach(() => {
  editorStore.getState().load(sceneFromTemplate(templateById('f-circle')!.template), 'f-circle');
  editorStore.getState().select({ kind: 'text', id: 'wish' });
});

describe('a manual direction choice survives reopening text entry (R1-B3)', () => {
  test('typing follows the first strong character while direction is automatic', async () => {
    await openEntry();
    await fireEvent.changeText(screen.getByLabelText('Poster text'), 'علی Happy Birthday');
    expect(wish().direction).toBe('rtl');
  });

  test('RTL chosen in text entry is kept after Done, reopening and typing', async () => {
    const first = await openEntry();
    await fireEvent.press(screen.getByRole('radio', { name: 'RTL' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }));
    await first.unmount();
    expect(wish()).toMatchObject({ direction: 'rtl', directionSource: 'manual' });

    await openEntry();
    await fireEvent.changeText(screen.getByLabelText('Poster text'), `${wish().text}!`);
    expect(wish().direction).toBe('rtl');
    expect(screen.getByRole('radio', { name: 'RTL' })).toBeChecked();
  });

  test('a direction chosen in the Adjust panel is also kept while typing', async () => {
    editorStore.getState().openPanel('adjust');
    const panel = await render(
      <ContextPanel scene={editorStore.getState().history.present} onAddText={() => {}} onEditText={() => {}} />,
    );
    await fireEvent.press(screen.getByRole('radio', { name: 'Right to left' }));
    await panel.unmount();
    expect(wish()).toMatchObject({ direction: 'rtl', directionSource: 'manual' });

    await openEntry();
    await fireEvent.changeText(screen.getByLabelText('Poster text'), 'Happy Birthday!');
    expect(wish().direction).toBe('rtl');
  });
});
