import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from './theme';

type Props = { label: string; caption?: string; selected: boolean; onPress: () => void };

/** A single-choice chip (36 dp visual inside a 48 dp target). Selected: ink fill, inverse label. */
export function Chip({ label, caption, selected, onPress }: Props) {
  const t = useTheme();
  const fg = selected ? t.bg : t.text;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={caption ? `${label}, ${caption}` : label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={styles.target}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.chip,
            { backgroundColor: selected ? t.text : t.surface, borderColor: selected ? t.text : t.borderStrong, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[TYPE.label, { color: fg }]} maxFontSizeMultiplier={1.6}>
            {label}
          </Text>
          {caption ? (
            <Text style={[TYPE.caption, { color: fg, opacity: 0.8 }]} maxFontSizeMultiplier={1.6}>
              {caption}
            </Text>
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: TOUCH, justifyContent: 'center' },
  chip: {
    minHeight: 36,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.xs,
    justifyContent: 'center',
  },
});
