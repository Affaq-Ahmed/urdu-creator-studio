import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { baseDirection } from '@/rendering/bidi';
import type { TextLayer } from '@/rendering/scene';
import { Button } from '@/ui/Button';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { RADIUS, SPACE, TYPE, useTheme } from '@/ui/theme';

import { updateText } from '../actions';
import { countGraphemes, MAX_TEXT_GRAPHEMES } from '../graphemes';
import { editorStore } from '../store';

/** The counter turns to the warning colour from here (S2). */
const WARN_AT = 180;

/**
 * Text entry docked above the keyboard. The live poster above is the true Nastaliq render; typing
 * updates it without history, Done commits one undo step and Cancel restores the text.
 */
export function TextEntry({ layer, onClose }: { layer: TextLayer; onClose: () => void }) {
  const t = useTheme();
  const [text, setText] = useState(layer.text);
  const [direction, setDirection] = useState(layer.direction);
  const [manual, setManual] = useState(layer.directionSource === 'manual');
  const [blocked, setBlocked] = useState<string | null>(null);
  const id = layer.id;
  const began = useRef(false);

  useEffect(() => {
    editorStore.getState().beginGesture();
    began.current = true;
    return () => {
      // Leaving without Done or Cancel (e.g. the screen closes) keeps the typed text as one step.
      if (began.current) editorStore.getState().endGesture();
    };
  }, []);

  const preview = (nextText: string, nextDirection: 'rtl' | 'ltr', chosen = manual) =>
    editorStore
      .getState()
      .updateGesture((base) =>
        updateText(base, id, { text: nextText, direction: nextDirection, ...(chosen ? { directionSource: 'manual' as const } : {}) }),
      );

  const onChange = (next: string) => {
    if (countGraphemes(next) > MAX_TEXT_GRAPHEMES) {
      setBlocked(`Up to ${MAX_TEXT_GRAPHEMES} characters per text layer.`);
      return;
    }
    setBlocked(null);
    const nextDirection = manual ? direction : baseDirection(next, direction);
    setText(next);
    setDirection(nextDirection);
    preview(next, nextDirection);
  };

  const finish = (commit: boolean) => {
    const state = editorStore.getState();
    if (!commit) state.updateGesture((base) => base);
    state.endGesture();
    began.current = false;
    onClose();
  };

  const count = countGraphemes(text);
  const empty = text.trim().length === 0;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.dock}>
      <View style={[styles.panel, { backgroundColor: t.surfaceRaised, borderTopColor: t.border }]}>
        <TextInput
          autoFocus
          multiline
          value={text}
          onChangeText={onChange}
          autoCorrect={false}
          autoCapitalize="sentences"
          accessibilityLabel="Poster text"
          accessibilityHint="The poster above shows the final lettering"
          style={[TYPE.body, styles.input, { color: t.text, borderColor: t.borderStrong, textAlign: direction === 'rtl' ? 'right' : 'left', writingDirection: direction }]}
        />
        <View style={styles.row}>
          <SegmentedControl
            label="Text direction"
            value={direction}
            onChange={(d) => {
              setManual(true);
              setDirection(d);
              preview(text, d, true);
            }}
            options={[
              { value: 'rtl', label: 'RTL' },
              { value: 'ltr', label: 'LTR' },
            ]}
          />
          <Text
            accessibilityLabel={`${count} of ${MAX_TEXT_GRAPHEMES} characters`}
            style={[TYPE.caption, { color: count >= WARN_AT ? t.warning : t.textSecondary }]}
          >
            {count}/{MAX_TEXT_GRAPHEMES}
          </Text>
        </View>
        {blocked ? (
          <Text accessibilityRole="alert" style={[TYPE.caption, { color: t.warning }]}>
            {blocked}
          </Text>
        ) : null}
        <View style={styles.row}>
          <View style={styles.grow}>
            <Button label="Cancel" variant="secondary" onPress={() => finish(false)} />
          </View>
          <View style={styles.grow}>
            <Button label="Done" onPress={() => finish(true)} disabled={empty} hint={empty ? 'Type some text first' : undefined} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  // In the layout flow, not absolute: the flex stage above shrinks so the poster stays visible.
  dock: {},
  panel: { borderTopWidth: StyleSheet.hairlineWidth, padding: SPACE.md, gap: SPACE.sm },
  input: { minHeight: 72, maxHeight: 140, borderWidth: 1, borderRadius: RADIUS.md, padding: SPACE.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.md },
  grow: { flex: 1 },
});
