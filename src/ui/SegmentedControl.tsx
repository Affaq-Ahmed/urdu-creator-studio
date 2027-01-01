import { Pressable, StyleSheet, Text, View } from 'react-native';

import { RADIUS, SPACE, TOUCH, TYPE, useTheme } from './theme';

type Option<T extends string> = { value: T; label: string; hint?: string };
type Props<T extends string> = { label: string; value: T; options: Option<T>[]; onChange: (value: T) => void };

/** 2–4 equal segments; the selected one has the surface fill and heavier weight. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: Props<T>) {
  const t = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, { backgroundColor: t.surfaceSunken }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.hint ? `${o.label}, ${o.hint}` : o.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={styles.segment}
          >
            <View style={[styles.face, selected && { backgroundColor: t.surface, borderColor: t.borderStrong }]}>
              <Text style={[TYPE.label, { color: t.text, fontWeight: selected ? '700' : '500' }]} maxFontSizeMultiplier={1.6}>
                {o.label}
              </Text>
              {o.hint ? (
                <Text style={[TYPE.caption, { color: t.textSecondary }]} maxFontSizeMultiplier={1.6}>
                  {o.hint}
                </Text>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: RADIUS.md, padding: 2, gap: 2 },
  segment: { flex: 1, minHeight: TOUCH },
  face: {
    flex: 1,
    minHeight: 40,
    borderRadius: RADIUS.md - 2,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACE.xs,
  },
});
