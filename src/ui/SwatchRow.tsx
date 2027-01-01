import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from './Icon';
import { contrastRatio, RADIUS, SPACE, TOUCH, useTheme } from './theme';

export type Swatch = { value: string; name: string };
type Props = { label: string; value: string; colors: Swatch[]; onSelect: (value: string) => void };

const opaque = (rgba: string) => rgba.slice(0, 7);

/** Curated colours as 32 dp swatches in 48 dp targets; each has a spoken colour name. No free picker in V1. */
export function SwatchRow({ label, value, colors, onSelect }: Props) {
  const t = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <View style={styles.row}>
        {colors.map((c) => {
          const selected = c.value.toUpperCase() === value.toUpperCase();
          const check = contrastRatio(opaque(c.value), '#1D1B18') > contrastRatio(opaque(c.value), '#FFFFFF') ? '#1D1B18' : '#FFFFFF';
          return (
            <Pressable
              key={c.value}
              accessibilityRole="radio"
              accessibilityLabel={c.name}
              accessibilityState={{ checked: selected }}
              onPress={() => onSelect(c.value)}
              style={styles.target}
            >
              <View
                style={[
                  styles.swatch,
                  { backgroundColor: opaque(c.value), borderColor: selected ? t.text : t.border, borderWidth: selected ? 2 : 1 },
                ]}
              >
                {selected ? <Icon name="check" size={18} color={check} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: SPACE.xs, paddingHorizontal: SPACE.sm },
  target: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 32, height: 32, borderRadius: RADIUS.sm, alignItems: 'center', justifyContent: 'center' },
});
